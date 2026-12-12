import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Inbox,
  Kanban,
  Settings,
  Zap,
  X,
  LogOut,
  LogIn,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Sidebar({ isOpen, onClose, counts }) {
  const { user, isDemoMode, logout } = useAuth();

  const navItems = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    {
      to: "/inbox",
      label: "Customer Inbox",
      icon: Inbox,
      badge:
        counts.criticalOpen > 0
          ? { text: `${counts.criticalOpen} Critical`, tone: "critical" }
          : null,
    },
    {
      to: "/board",
      label: "Action Board",
      icon: Kanban,
      badge: { text: `${counts.openTickets} Open`, tone: "teal" },
    },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between bg-slate-950 px-4 py-6 text-slate-200 transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="mb-6 flex items-center justify-between border-b border-white/10 px-2 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 text-white shadow-lg shadow-teal-500/25">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight text-white">
                  Smart Email Triage
                </div>
                <div className="text-[11px] font-medium text-teal-400">
                  Live Action Board
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Workspace
          </p>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "border-l-2 border-teal-400 bg-teal-500/15 text-white"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 text-teal-400" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>

                  {item.badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        item.badge.tone === "critical"
                          ? "bg-rose-500/25 text-rose-200"
                          : "bg-teal-500/20 text-teal-300"
                      }`}
                    >
                      {item.badge.text}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-teal-400 animate-live-dot" />
              <span>{isDemoMode ? "Interactive Demo Mode" : "Live FastAPI Connected"}</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              {isDemoMode
                ? "Exploring with realistic sample tickets & live SLA countdowns."
                : "Subscribed to real-time SSE stream with JWT session."}
            </p>
          </div>

          {user && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  {user.avatar || "PL"}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {user.role}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                title={isDemoMode ? "Exit demo & sign in" : "Sign out"}
                aria-label={isDemoMode ? "Exit demo and sign in" : "Sign out"}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                {isDemoMode ? (
                  <LogIn className="h-4 w-4" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
