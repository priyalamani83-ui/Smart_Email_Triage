import { apiRequest } from "./client";

export const ticketsApi = {
  list: () => apiRequest("/tickets"),
  createFromEmail: (emailId) =>
    apiRequest(`/tickets/from-email/${emailId}`, {
      method: "POST",
    }),
  update: (ticketId, updates) =>
    apiRequest(`/tickets/${ticketId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),
};
