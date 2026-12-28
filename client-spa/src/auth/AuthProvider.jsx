import { useState, useEffect } from "react";
import { AuthContext } from "./AuthContext";
import { api, clearSession } from "../api/client";

function normalizeUser(u) {
  if (!u || typeof u !== "object") return null;
  const role = String(u.role ?? u.type ?? u.userRole ?? "").toLowerCase();
  return { ...u, role, isAuthenticated: true };
}

export function AuthProvider({ children }) {
  // Registration drafts stay in memory; never persist passwords in browser storage.
  const [devRegistration, setDevRegistration] = useState(null);
  const [devProfileDraft, setDevProfileDraft] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [sessionAttempt, setSessionAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let timer;
    const expire = () => {
      clearSession();
      if (active) {
        setUser(null);
        setSessionError("");
        setLoading(false);
      }
    };
    window.addEventListener("auth:expired", expire);
    const onStorage = (event) => {
      if (event.key === "token" || event.key === null) {
        setLoading(true);
        setUser(null);
        setSessionAttempt((prev) => prev + 1);
      }
    };
    window.addEventListener("storage", onStorage);
    const token = localStorage.getItem("token");
    setLoading(true);
    setSessionError("");
    if (!token) expire();
    else {
      // Only the server authorises access. Read the claim to choose the session endpoint.
      let payload;
      try {
        payload = JSON.parse(
          atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
        );
        const remaining = payload.exp * 1000 - Date.now();
        if (!Number.isFinite(remaining) || remaining <= 0) expire();
        else timer = setTimeout(expire, Math.min(remaining, 2147483647));
      } catch {
        expire();
      }
      if (timer)
        api
          .get(
            payload.role === "master" ? "/api/master/session" : "/api/profile",
          )
          .then(({ data }) => {
            if (!active || token !== localStorage.getItem("token")) return;
            setUserFromProfile(data.profile);
          })
          .catch((error) => {
            if (active && error.response?.status !== 401) {
              setSessionError(
                "Could not verify your session. Check the connection and try again.",
              );
            }
          })
          .finally(() => {
            if (active) setLoading(false);
          });
    }
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("auth:expired", expire);
      window.removeEventListener("storage", onStorage);
    };
  }, [sessionAttempt]);

  function setSession(input) {
    const payload = input?.data ?? input ?? null;
    const token = payload?.token ?? null;
    const normalized = normalizeUser(payload?.user ?? payload?.account ?? null);

    if (token) localStorage.setItem("token", token);
    else localStorage.removeItem("token");

    if (normalized) {
      localStorage.setItem("user", JSON.stringify(normalized));
      setUser(normalized);
      setSessionAttempt((prev) => prev + 1);
    } else {
      localStorage.removeItem("user");
      setUser(null);
    }
  }

  function setUserFromProfile(profile) {
    if (!profile) return;

    setUser((prev) => {
      const updated = {
        ...(prev || {}),
        ...profile,
        role: String(profile.role ?? prev?.role ?? "").toLowerCase(),
        isAuthenticated: true,
      };

      // Photos belong in the persisted profile, not in browser session storage.
      const { id, name, email, role } = updated;
      localStorage.setItem("user", JSON.stringify({ id, name, email, role }));
      return updated;
    });
  }

  async function login({ email, password, role }) {
    const res = await api.post("/auth/login", { email, password, role });
    setSession(res);
    return res;
  }

  async function register({ name, email, password, role, profile }) {
    const res = await api.post("/auth/register", {
      name,
      email,
      password,
      role,
      profile,
    });
    setSession(res);
    return res;
  }

  function logout() {
    setDevRegistration(null);
    setDevProfileDraft(null);
    clearSession();
    setSessionError("");
    setSessionAttempt((prev) => prev + 1);

    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        devRegistration,
        setDevRegistration,
        devProfileDraft,
        setDevProfileDraft,
        user,
        loading,
        sessionError,
        retrySession: () => setSessionAttempt((prev) => prev + 1),
        login,
        register,
        logout,
        setUserFromProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
