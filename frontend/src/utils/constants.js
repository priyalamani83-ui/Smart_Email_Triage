export const CLASSIFICATIONS = [
  "Technical Issue",
  "Billing",
  "Security",
  "Account Access",
  "Refund / SLA",
  "Feature Request",
];

export const PRIORITIES = ["Critical", "High", "Medium", "Low"];

export const SENTIMENTS = ["Urgent", "Negative", "Neutral", "Positive"];

/**
 * Maps canonical FastAPI backend TicketStatus IDs to the UI Kanban column labels.
 */
export const KANBAN_COLUMNS = [
  {
    id: "Pending",
    label: "New",
    description: "Newly triaged tickets ready for assignment",
    accent: "teal",
  },
  {
    id: "In Progress",
    label: "In Progress",
    description: "Actively being investigated by an owner",
    accent: "blue",
  },
  {
    id: "Waiting on Customer",
    label: "Waiting",
    description: "Awaiting customer response or verification",
    accent: "amber",
  },
  {
    id: "Resolved",
    label: "Resolved",
    description: "Completed and verified within SLA",
    accent: "emerald",
  },
];

export const TICKET_STATUSES = KANBAN_COLUMNS.map((col) => col.id);

export const STATUS_LABEL_MAP = Object.fromEntries(
  KANBAN_COLUMNS.map((col) => [col.id, col.label])
);

export const ASSIGNEES = [
  "Unassigned",
  "Devika R.",
  "Siddharth M.",
  "Neha P.",
  "Aman V.",
  "Priya L.",
];

export const DEFAULT_SLA_TARGETS = {
  Critical: 30,
  High: 120,
  Medium: 240,
  Low: 480,
};

export const SIMULATED_EMAIL_TEMPLATES = [
  {
    senderName: "Nikhil Verma",
    senderEmail: "nikhil@zencloud.ai",
    company: "ZenCloud AI",
    subject: "Critical: Webhook signature verification failing after key rotation",
    preview:
      "All incoming triage webhooks started returning 401 Invalid Signature in production...",
    body:
      "Hi Team,\n\nAll incoming webhook deliveries are failing signature verification (HTTP 401) in our production cluster after the scheduled key rotation.\n\nPlease help regenerate or verify the signing secret immediately.\n\nThanks,\nNikhil Verma\nStaff Engineer, ZenCloud AI",
    classification: "Security",
    priority: "Critical",
    sentiment: "Urgent",
    confidence: 97,
    suggestedAction: "Verify HMAC signing secret sync and notify customer",
  },
  {
    senderName: "Kavita Rao",
    senderEmail: "krao@paystream.in",
    company: "PayStream Fintech",
    subject: "Urgent: Payment checkout gateway returning 503 outage in EU-West",
    preview:
      "Checkout API requests are dropping with 503 Service Unavailable for 12 minutes...",
    body:
      "Urgent Support,\n\nOur EU-West checkout gateway has been returning HTTP 503 for the past 12 minutes. Merchant settlements are queued.\n\nPlease open an immediate incident bridge.\n\nKavita Rao\nVP Reliability, PayStream",
    classification: "Technical Issue",
    priority: "Critical",
    sentiment: "Urgent",
    confidence: 98,
    suggestedAction: "Escalate to SRE On-Call and verify EU-West ingress pool",
  },
  {
    senderName: "Sanjay Kulkarni",
    senderEmail: "sanjay@orbitretail.co",
    company: "Orbit Retail",
    subject: "Duplicate enterprise subscription invoice #INV-9104 charged twice",
    preview:
      "Finance noticed two identical $1,850 charges on our corporate Amex this morning...",
    body:
      "Hi Billing,\n\nWe were charged twice for Invoice #INV-9104 ($1,850 x 2) on our corporate Amex this morning.\n\nCould you reverse the duplicate transaction today?\n\nThanks,\nSanjay Kulkarni",
    classification: "Billing",
    priority: "High",
    sentiment: "Negative",
    confidence: 95,
    suggestedAction: "Inspect Stripe payment intent and issue duplicate refund",
  },
];
