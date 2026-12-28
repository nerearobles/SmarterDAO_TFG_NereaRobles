import axios from "axios";
import { DRAFT_PREFIX } from "../utils/projectDraft";
import { userMessage } from "./messages";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000",
  headers: { "Content-Type": "application/json" },
});

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith(DRAFT_PREFIX)) sessionStorage.removeItem(key);
  }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    error.message = userMessage(
      error?.response?.data?.message || error?.response?.data?.error,
      error.response?.status,
    );
    const sentToken = error.config?.headers?.Authorization;
    if (
      error.response?.status === 401 &&
      sentToken === `Bearer ${localStorage.getItem("token")}`
    ) {
      clearSession();
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  },
);
