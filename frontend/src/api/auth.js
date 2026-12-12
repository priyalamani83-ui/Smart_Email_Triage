import { apiRequest } from "./client";

export const authApi = {
  login: (credentials) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),
  me: () => apiRequest("/auth/me"),
  logout: () =>
    apiRequest("/auth/logout", {
      method: "POST",
    }),
};
