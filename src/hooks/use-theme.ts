import { useSyncExternalStore } from "react";
import { getTheme, resolveTheme, setTheme as persist, watchSystemTheme, type Theme } from "@/lib/theme";

// One shared theme store, so every component (header toggle, toasts, map
// tiles) sees the same value and updates together.
type Snapshot = { theme: Theme; resolved: "light" | "dark" };

let snapshot: Snapshot = { theme: getTheme(), resolved: resolveTheme(getTheme()) };
const listeners = new Set<() => void>();

function emit() {
  snapshot = { theme: getTheme(), resolved: resolveTheme(getTheme()) };
  listeners.forEach((l) => l());
}

let unwatch: (() => void) | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!unwatch) {
    unwatch = watchSystemTheme(() => {
      const t = getTheme();
      if (t === "system") emit();
      return t;
    });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && unwatch) {
      unwatch();
      unwatch = null;
    }
  };
}

export function setTheme(t: Theme) {
  persist(t);
  emit();
}

export function useTheme() {
  const { theme, resolved } = useSyncExternalStore(subscribe, () => snapshot);
  return { theme, resolved, setTheme };
}
