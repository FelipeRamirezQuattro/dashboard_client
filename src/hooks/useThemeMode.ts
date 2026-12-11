import { useCallback, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export const THEME_STORAGE_KEY = "theme-mode";

const systemMode = (): ThemeMode =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";

const storedMode = (): ThemeMode | null => {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
};

// Forces the design system's light/dark mode through the class on <html>.
// Until the user picks one, the system preference is used.
export const useThemeMode = () => {
  const [mode, setMode] = useState<ThemeMode>(() => storedMode() ?? systemMode());

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(mode);
  }, [mode]);

  const toggleMode = useCallback(() => {
    setMode((current) => {
      const next: ThemeMode = current === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  return { mode, toggleMode };
};
