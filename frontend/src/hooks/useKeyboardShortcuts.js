import { useEffect } from "react";

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName?.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function useKeyboardShortcuts({
  onFocusSearch,
  onToggleTheme,
  onOpenShortcuts,
  onEscape,
  onNavigate,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onEscape?.();
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;

      if (event.key === "/") {
        event.preventDefault();
        onFocusSearch?.();
      } else if (event.key === "?") {
        event.preventDefault();
        onOpenShortcuts?.();
      } else if (event.key.toLowerCase() === "t") {
        event.preventDefault();
        onToggleTheme?.();
      } else if (event.key === "1") {
        onNavigate?.("/");
      } else if (event.key === "2") {
        onNavigate?.("/inbox");
      } else if (event.key === "3") {
        onNavigate?.("/board");
      } else if (event.key === "4") {
        onNavigate?.("/settings");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onFocusSearch, onToggleTheme, onOpenShortcuts, onEscape, onNavigate]);
}
