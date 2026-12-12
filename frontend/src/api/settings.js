import { apiRequest } from "./client";

export const settingsApi = {
  get: () => apiRequest("/settings"),
  update: (updates) =>
    apiRequest("/settings", {
      method: "PUT",
      body: JSON.stringify(updates),
    }),
};
