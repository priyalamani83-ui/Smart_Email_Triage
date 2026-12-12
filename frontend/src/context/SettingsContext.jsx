import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "../api/settings";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { DEFAULT_SLA_TARGETS } from "../utils/constants";
import { DEMO_SETTINGS } from "../utils/demoData";

const SAVED_FILTERS_KEY = "triage_saved_filters";
const DEMO_SETTINGS_KEY = "triage_demo_settings";

const DEFAULT_SAVED_FILTERS = [
  {
    id: "preset-critical",
    name: "Critical Unresolved",
    priority: "Critical",
    category: "All",
    unreadOnly: false,
  },
  {
    id: "preset-security",
    name: "Security Incidents",
    priority: "All",
    category: "Security",
    unreadOnly: false,
  },
  {
    id: "preset-unread",
    name: "Unread Queue",
    priority: "All",
    category: "All",
    unreadOnly: true,
  },
];

const SettingsContext = createContext(null);

function loadDemoSettings() {
  try {
    const raw = localStorage.getItem(DEMO_SETTINGS_KEY);
    return raw ? { ...DEMO_SETTINGS, ...JSON.parse(raw) } : DEMO_SETTINGS;
  } catch {
    return DEMO_SETTINGS;
  }
}

export function SettingsProvider({ children }) {
  const { isAuthenticated, isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const [savedFilters, setSavedFilters] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_FILTERS_KEY);
      return raw ? JSON.parse(raw) : DEFAULT_SAVED_FILTERS;
    } catch {
      return DEFAULT_SAVED_FILTERS;
    }
  });

  const { data: settings = DEMO_SETTINGS, isLoading } = useQuery({
    queryKey: ["settings"],
    queryFn: () => (isDemoMode ? loadDemoSettings() : settingsApi.get()),
    enabled: isAuthenticated,
    staleTime: 60_000,
    placeholderData: DEMO_SETTINGS,
  });

  const mutation = useMutation({
    mutationFn: async (updates) => {
      if (isDemoMode) {
        const merged = {
          ...loadDemoSettings(),
          ...updates,
          slaTargets: updates.slaTargets
            ? { ...DEFAULT_SLA_TARGETS, ...updates.slaTargets }
            : loadDemoSettings().slaTargets,
        };
        localStorage.setItem(DEMO_SETTINGS_KEY, JSON.stringify(merged));
        return merged;
      }
      return settingsApi.update(updates);
    },
    onMutate: async (updates) => {
      await queryClient.cancelQueries({ queryKey: ["settings"] });
      const previous = queryClient.getQueryData(["settings"]);
      queryClient.setQueryData(["settings"], (old = DEMO_SETTINGS) => ({
        ...old,
        ...updates,
      }));
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(["settings"], ctx.previous);
      addToast({
        title: "Settings update failed",
        message: err.message || "Could not save workspace settings.",
        tone: "critical",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["settings"], updated);
      addToast({
        title: "Settings saved",
        message: "Workspace preferences updated.",
        tone: "success",
      });
    },
  });

  const saveFilter = useCallback((filter) => {
    setSavedFilters((prev) => {
      const next = [
        {
          id: `filter-${Date.now()}`,
          name: filter.name.trim(),
          priority: filter.priority || "All",
          category: filter.category || "All",
          unreadOnly: Boolean(filter.unreadOnly),
        },
        ...prev,
      ];
      localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const deleteSavedFilter = useCallback((id) => {
    setSavedFilters((prev) => {
      const next = prev.filter((item) => item.id !== id);
      localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      settings,
      slaTargets: settings?.slaTargets || DEFAULT_SLA_TARGETS,
      isLoading,
      isSaving: mutation.isPending,
      updateSettings: mutation.mutateAsync,
      savedFilters,
      saveFilter,
      deleteSavedFilter,
    }),
    [
      settings,
      isLoading,
      mutation.isPending,
      mutation.mutateAsync,
      savedFilters,
      saveFilter,
      deleteSavedFilter,
    ]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
