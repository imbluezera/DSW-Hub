import type { Theme } from "./schema";

const specs = [
  ["akai", "Akai", "#101010", "#1B1B1B", "#F1F0E9", "#E33939"],
  ["midnight", "Midnight", "#100E17", "#1B1825", "#EEEAF5", "#A58AEE"],
  ["touge", "Touge", "#101612", "#19221C", "#E8EEE6", "#8BC69B"],
  ["amber", "Amber", "#15130F", "#211E17", "#F2EADB", "#E8AD49"],
  ["panda", "Panda", "#ECEAE3", "#F7F5EF", "#191919", "#BD292B"],
  ["aozora", "Aozora", "#0E141D", "#18212D", "#E8EEF6", "#5B9AEF"],
];
export const officialThemes: Theme[] = specs.map(([id, name, background, surface, foreground, accent]) => ({
  schemaVersion: 1,
  id,
  name,
  author: "DSW Hub",
  description: `${name} / DSW Underground`,
  version: "1.0.0",
  appearance: id === "panda" ? "light" : "dark",
  tokens: {
    background,
    surface,
    foreground,
    accent,
    elevated: id === "panda" ? "#FFFFFF" : "#27272B",
    mutedForeground: id === "panda" ? "#595951" : "#A9A8A3",
    accentForeground:
      id === "akai"
        ? "#000000"
        : ["midnight", "touge", "amber", "aozora"].includes(id)
          ? "#101010"
          : "#FFFFFF",
    border: id === "panda" ? "#C9C6BE" : "#3C3C40",
    input: surface,
    hover: id === "panda" ? "#E0DDD5" : "#303034",
    selection: id === "panda" ? "#E5C3C1" : "#45343C",
    focusRing: accent,
    success: id === "panda" ? "#226B3F" : "#8BC69B",
    warning: id === "panda" ? "#795400" : "#E8AD49",
    error: id === "panda" ? "#A92327" : "#FF8589",
    info: id === "panda" ? "#215CA8" : "#80B5FC",
  },
}));
export const defaultTheme = officialThemes[0];
