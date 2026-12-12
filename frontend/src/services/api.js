const API_BASE = "/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.detail || `API request failed (${response.status})`);
  }

  return response.json();
}

export const api = {
  getEmails: () => request("/emails"),
  getTickets: () => request("/tickets"),
  createEmail: (email) =>
    request("/emails", {
      method: "POST",
      body: JSON.stringify(email),
    }),
  updateEmail: (emailId, updates) =>
    request(`/emails/${emailId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),
  createTicket: (emailId) =>
    request(`/tickets/from-email/${emailId}`, { method: "POST" }),
  updateTicket: (ticketId, updates) =>
    request(`/tickets/${ticketId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),
  reset: () => request("/reset", { method: "POST" }),
};
