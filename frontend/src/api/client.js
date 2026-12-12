export const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export const DEMO_MODE_KEY = "triage_demo_mode";
export const USER_STORAGE_KEYS = [
  DEMO_MODE_KEY,
  "triage_saved_filters",
  "triage_demo_settings",
  "triage_theme_preference",
];

export function isDemoModeActive() {
  return localStorage.getItem(DEMO_MODE_KEY) === "true";
}

// Auth now uses an httpOnly cookie set by the backend (never JS-readable).
// `credentials: "include"` makes fetch send it same-origin and cross-origin
// when CORS_ORIGINS allows the frontend origin. Older Bearer tokens stored
// by previous builds are deliberately ignored and purged on sign-out.
export function purgeLegacyToken() {
  localStorage.removeItem("triage_jwt_token");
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
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = body?.detail || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, body);
  }

  if (response.status === 204) return null;
  return response.json();
}
