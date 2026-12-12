export const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export const AUTH_TOKEN_KEY = "triage_jwt_token";
export const DEMO_MODE_KEY = "triage_demo_mode";

export function getStoredToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function isDemoModeActive() {
  return localStorage.getItem(DEMO_MODE_KEY) === "true";
}

export class ApiError extends Error {
  constructor(message, status, detail = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message =
      body?.detail || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, body);
  }

  if (response.status === 204) return null;
  return response.json();
}
