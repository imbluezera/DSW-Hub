import { type CSSProperties, createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { defaults, type Preferences, readPreferences, writePreferences } from "../storage/preferences";
import { defaultTheme, officialThemes } from "./official";
import type { Theme } from "./schema";
export function themeStyle(theme: Theme): CSSProperties {
  const result: Record<string, string> = { colorScheme: theme.appearance };
  for (const [key, value] of Object.entries(theme.tokens))
    result[`--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`] = value;
  return result as CSSProperties;
}
function usePreferences() {
  const [initial] = useState(() => {
    try {
      return readPreferences(localStorage);
    } catch {
      return { value: defaults, error: "Armazenamento local indisponível." };
    }
  });
  const [prefs, setPrefs] = useState<Preferences>(initial.value);
  const [storageError, setStorageError] = useState(initial.error);
  const themes = [...officialThemes, ...prefs.customThemes];
  const active = themes.find((t) => t.id === prefs.activeTheme) ?? defaultTheme;
  useEffect(() => {
    try {
      writePreferences(localStorage, prefs);
    } catch {
      setStorageError("Não foi possível salvar as preferências. Verifique o armazenamento disponível.");
    }
  }, [prefs]);
  useEffect(() => {
    const style = themeStyle(active);
    for (const [key, value] of Object.entries(style)) {
      if (key === "colorScheme") document.documentElement.style.colorScheme = String(value);
      else document.documentElement.style.setProperty(key, String(value));
    }
    document.documentElement.dataset.motion = String(prefs.animations);
  }, [active, prefs.animations]);
  return { prefs, setPrefs, themes, active, storageError };
}
const Context = createContext<ReturnType<typeof usePreferences> | null>(null);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const value = usePreferences();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useTheme() {
  const value = useContext(Context);
  if (!value) throw new Error("ThemeProvider ausente");
  return value;
}
// Future catalogue adapters return untrusted JSON, validated by themeSchema before entering storage.
export interface ThemeCatalogue {
  list(): Promise<unknown[]>;
}
