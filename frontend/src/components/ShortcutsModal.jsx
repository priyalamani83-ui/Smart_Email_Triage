import { Keyboard, X } from "lucide-react";

const SHORTCUTS = [
  { key: "/", description: "Focus global search" },
  { key: "1", description: "Go to Dashboard" },
  { key: "2", description: "Go to Customer Inbox" },
  { key: "3", description: "Go to Action Board" },
  { key: "4", description: "Go to Settings" },
  { key: "T", description: "Toggle Light / Dark theme" },
  { key: "?", description: "Show keyboard shortcuts" },
  { key: "Esc", description: "Close open drawer or modal" },
];

export default function ShortcutsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Keyboard
              className="h-5 w-5 text-teal-600 dark:text-teal-400"
              aria-hidden="true"
            />
            <h2
              id="shortcuts-modal-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {SHORTCUTS.map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between py-2.5 text-sm"
            >
              <span className="text-slate-700 dark:text-slate-300">
                {item.description}
              </span>
              <kbd className="rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {item.key}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
