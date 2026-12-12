import { apiRequest } from "./client";

export const emailsApi = {
  list: () => apiRequest("/emails"),
  create: (email) =>
    apiRequest("/emails", {
      method: "POST",
      body: JSON.stringify(email),
    }),
  update: (emailId, updates) =>
    apiRequest(`/emails/${emailId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),
  retriage: (emailId) =>
    apiRequest(`/emails/${emailId}/retriage`, {
      method: "POST",
    }),
  submitFeedback: (emailId, payload) =>
    apiRequest(`/emails/${emailId}/feedback`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  saveReply: (emailId, payload) =>
    apiRequest(`/emails/${emailId}/reply`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  snooze: (emailId, minutes = 60) =>
    apiRequest(`/emails/${emailId}/snooze`, {
      method: "POST",
      body: JSON.stringify({ minutes }),
    }),
  resetWorkspace: () =>
    apiRequest("/reset", {
      method: "POST",
    }),
};
