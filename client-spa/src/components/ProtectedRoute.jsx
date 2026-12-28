import LoadingState from "./LoadingState";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function ProtectedRoute({ children, roles }) {
  const { user, loading, sessionError, retrySession } = useAuth() || {};
  const location = useLocation();
  const isAuthed = Boolean(user);

  if (loading) return <LoadingState label="Checking session…" />;
  if (sessionError)
    return (
      <div className="feedback feedback-error" role="alert">
        <p>{sessionError}</p>
        <button className="btn pill" onClick={retrySession}>
          Retry
        </button>
      </div>
    );
  if (!isAuthed) {
    return (
      <Navigate
        to={roles?.includes("dev") ? "/login/dev" : "/login/client"}
        state={{ from: location }}
        replace
      />
    );
  }

  if (roles?.length) {
    const wanted = roles.map((r) => String(r).toLowerCase());
    const role = String(user?.role || "").toLowerCase();

    if (!wanted.includes(role)) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
}
