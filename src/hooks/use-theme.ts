import { useEffect, useState } from "react";
import { getTheme, resolveTheme, setTheme as persist, watchSystemTheme, type Theme } from "@/lib/theme";

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const [resolved, setResolved] = useState(() => resolveTheme(getTheme()));

  useEffect(
    () =>
      watchSystemTheme(() => {
        const t = getTheme();
        if (t === "system") setResolved(resolveTheme("system"));
        return t;
      }),
    [],
  );

  const setTheme = (t: Theme) => {
    persist(t);
    setThemeState(t);
    setResolved(resolveTheme(t));
  };

  return { theme, resolved, setTheme };
}
