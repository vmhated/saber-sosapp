import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "sos-saber-theme";
export type ThemeMode = "light" | "dark";

export function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>("light");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    const initial: ThemeMode =
      stored ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initial);
    applyTheme(initial);
  }, []);

  const update = useCallback((mode: ThemeMode) => {
    setTheme(mode);
    applyTheme(mode);
    window.localStorage.setItem(STORAGE_KEY, mode);
  }, []);

  const toggle = useCallback(() => {
    update(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }, [update]);

  return { theme, setTheme: update, toggle };
}

export const themeBootScript = `(function(){try{var m=localStorage.getItem('${STORAGE_KEY}');if(!m){m=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}if(m==='dark'){document.documentElement.classList.add('dark');}document.documentElement.style.colorScheme=m;}catch(e){}})();`;
