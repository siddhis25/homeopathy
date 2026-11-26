import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type ThemePreference = "light" | "dark" | "system";

interface ThemeCtx {
  preference: ThemePreference;
  resolved: "light" | "dark";
  setPreference: (p: ThemePreference) => void;
  toggle: () => void;
}

const Ctx = createContext<ThemeCtx | null>(null);
const KEY = "hg-theme";
const media = () => window.matchMedia("(prefers-color-scheme: dark)");
/** A host page (e.g. an embedding viewer) may pin the theme with data-theme on <html>. */
const hostTheme = () => document.documentElement.getAttribute("data-theme");
const systemIsDark = () => (hostTheme() ? hostTheme() === "dark" : media().matches);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPref] = useState<ThemePreference>(() => {
    try {
      return (localStorage.getItem(KEY) as ThemePreference | null) ?? "system";
    } catch {
      return "system";
    }
  });
  const [systemDark, setSystemDark] = useState(systemIsDark);

  useEffect(() => {
    const m = media();
    const onChange = () => setSystemDark(systemIsDark());
    m.addEventListener("change", onChange);
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      m.removeEventListener("change", onChange);
      observer.disconnect();
    };
  }, []);

  const resolved = preference === "system" ? (systemDark ? "dark" : "light") : preference;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolved === "dark" ? "#0B1220" : "#16A34A");
  }, [resolved]);

  const setPreference = useCallback((p: ThemePreference) => {
    setPref(p);
    try {
      localStorage.setItem(KEY, p);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({ preference, resolved, setPreference, toggle: () => setPreference(resolved === "dark" ? "light" : "dark") }),
    [preference, resolved, setPreference],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
