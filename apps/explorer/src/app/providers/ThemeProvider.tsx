import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";

type Theme = "light" | "dark" | "auto";

const LS_KEY = "explorer.theme";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeCtx = createContext<ThemeContextValue | null>(null);

function getPreferredTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem(LS_KEY) as Theme | null;
  if (saved === "light" || saved === "dark" || saved === "auto") return saved;
  return "auto";
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setThemeState] = useState<Theme>(getPreferredTheme);
  const [resolved, setResolved] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  const setTheme = (next: Theme) => {
    setThemeState(next);
    if (typeof window !== "undefined") {
      localStorage.setItem(LS_KEY, next);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const apply = (next: "light" | "dark") => {
      setResolved(next);
      document.documentElement.setAttribute("data-theme", next);
    };
    const preferred = media?.matches ? "dark" : "light";
    if (theme === "auto") apply(preferred);
    else apply(theme);

    const onChange = (e: MediaQueryListEvent) => {
      if (theme !== "auto") return;
      apply(e.matches ? "dark" : "light");
    };

    media?.addEventListener?.("change", onChange);
    return () => {
      media?.removeEventListener?.("change", onChange);
    };
  }, [theme]);

  const value = useMemo<ThemeContextValue>(() => ({ theme, setTheme }), [theme]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
