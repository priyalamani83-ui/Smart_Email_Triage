import React from "react";

const PRIORITY_CLASS_MAP = {
  Critical: "priority-critical",
  High: "priority-high",
  Medium: "priority-medium",
  Low: "priority-low",
};

const CATEGORY_CLASS_MAP = {
  "Technical Issue": "cat-technical",
  Billing: "cat-billing",
  Security: "cat-security",
  "Account Access": "cat-access",
  "Refund / SLA": "cat-refund",
  "Feature Request": "cat-feature",
};

export function PriorityBadge({ priority }) {
  const cls = PRIORITY_CLASS_MAP[priority] || "priority-low";
  return (
    <span className={`badge ${cls}`}>
      <span className="priority-dot" />
      {priority}
    </span>
  );
}

export function ClassificationBadge({ label }) {
  const cls = CATEGORY_CLASS_MAP[label] || "cat-technical";
  return <span className={`badge ${cls}`}>{label}</span>;
}
