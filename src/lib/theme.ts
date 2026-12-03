// Theme rules (kept in step with the inline script in index.html and app/index.html):
// - localStorage "theme" holds "light" or "dark" when the person has chosen one.
//   The key is the same one the old app used, so an existing choice carries over.
// - No stored value means "system": follow prefers-color-scheme, live.
export type Theme = "light" | "dark" | "system";

const KEY = "theme";
const media = () => window.matchMedia("(prefers-color-scheme: dark)");

export function getTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(theme: Theme): "light" | "dark" {
  if (theme !== "system") return theme;
  return media().matches ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", resolveTheme(theme) === "dark");
}

export function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
  } catch {
    /* storage unavailable: theme still applies for this visit */
  }
  applyTheme(theme);
}

/** Re-applies the theme when the OS setting changes while on "system". */
export function watchSystemTheme(getCurrent: () => Theme) {
  const mq = media();
  const onChange = () => {
    if (getCurrent() === "system") applyTheme("system");
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
