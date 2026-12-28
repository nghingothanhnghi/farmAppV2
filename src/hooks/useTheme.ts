// src/hooks/useTheme.ts
import { useEffect } from "react";
import { useThemeContext } from "../contexts/themeContext";

export function useTheme() {
  const { theme, setTheme } = useThemeContext();

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  const isDark =
    theme === "dark" ||
    (theme === "system" && prefersDark);

  useEffect(() => {
    const root = document.documentElement;

    if (theme === "dark") root.classList.add("dark");
    else if (theme === "light") root.classList.remove("dark");
    else root.classList.toggle("dark", prefersDark);
  }, [theme]);

  return { theme, setTheme, isDark };
}

