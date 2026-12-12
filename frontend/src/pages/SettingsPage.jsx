import { useState } from "react";
import { CheckCircle2, Clock, Mail, Monitor, Moon, Sun } from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { useTheme } from "../context/ThemeContext";
import { PRIORITIES } from "../utils/constants";

function SettingsForm({ settings, isSaving, updateSettings }) {
  const { theme, setTheme } = useTheme();
  const [gmailAddress, setGmailAddress] = useState(
    settings.gmailAddress || "support@triageops.io"
  );
  const [slaTargets, setSlaTargets] = useState(settings.slaTargets);

  const handleToggleGmail = async () => {
    await updateSettings({
      gmailConnected: !settings.gmailConnected,
      gmailAddress,
    });
  };

  const handleSaveSla = async (e) => {
    e.preventDefault();
    await updateSettings({ slaTargets });
  };

  const handleThemeSelect = async (nextTheme) => {
    setTheme(nextTheme);
    await updateSettings({ theme: nextTheme });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Gmail Inbox Integration
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connect your support Gmail mailbox for automatic OAuth sync &amp; live
                triage
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              settings.gmailConnected
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {settings.gmailConnected && (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {settings.gmailConnected ? "Connected" : "Not Connected"}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="min-w-[240px] flex-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Support Mailbox Address
            <input
              type="email"
              value={gmailAddress}
              onChange={(e) => setGmailAddress(e.target.value)}
              placeholder="support@company.com"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleToggleGmail}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
              settings.gmailConnected
                ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                : "bg-teal-700 text-white hover:bg-teal-800"
            }`}
          >
            {settings.gmailConnected ? "Disconnect Gmail" : "Connect Gmail"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              SLA Response Targets (minutes)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Controls countdown thresholds and at-risk / breached states across tickets
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSla} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRIORITIES.map((priority) => (
              <label
                key={priority}
                className="block rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300"
              >
                {priority} SLA (mins)
                <input
                  type="number"
                  min={5}
                  max={4320}
                  value={slaTargets[priority] ?? 60}
                  onChange={(e) =>
                    setSlaTargets((prev) => ({
                      ...prev,
                      [priority]: Math.max(5, Number(e.target.value) || 5),
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save SLA Targets"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Theme &amp; Appearance
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Choose Light, Dark, or follow your operating system preference (shortcut: T)
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { id: "light", label: "Light", icon: Sun },
            { id: "dark", label: "Dark", icon: Moon },
            { id: "system", label: "System", icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleThemeSelect(opt.id)}
                aria-pressed={active}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? "border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-200"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, isSaving, updateSettings } = useSettings();
  const key = `${settings.gmailConnected}-${settings.gmailAddress}-${JSON.stringify(settings.slaTargets)}`;
  return (
    <SettingsForm
      key={key}
      settings={settings}
      isSaving={isSaving}
      updateSettings={updateSettings}
    />
  );
}
