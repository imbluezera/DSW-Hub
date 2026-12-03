import { z } from "zod";
import { banners } from "../banners/data";
import { themeSchema } from "../themes/schema";
export const STORAGE_KEY = "dsw-hub.preferences.v1";
export const preferencesSchema = z.object({
  activeTheme: z.string(),
  customThemes: z.array(themeSchema).max(100),
  sidebarCollapsed: z.boolean(),
  animations: z.boolean(),
  banner: z.object({
    mode: z.enum(["fixed", "random", "rotation", "minimal"]),
    id: z.string().refine((id) => banners.some((b) => b.id === id)),
    interval: z.number().int().min(5).max(120),
  }),
});
export type Preferences = z.infer<typeof preferencesSchema>;
export const defaults: Preferences = {
  activeTheme: "akai",
  customThemes: [],
  sidebarCollapsed: false,
  animations: true,
  banner: { mode: "fixed", id: "community", interval: 12 },
};
export function readPreferences(storage: Pick<Storage, "getItem">): { value: Preferences; error: string } {
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return { value: defaults, error: "" };
    return { value: preferencesSchema.parse(JSON.parse(text)), error: "" };
  } catch {
    return {
      value: defaults,
      error: "As preferências locais não puderam ser lidas. Os padrões foram restaurados.",
    };
  }
}
export function writePreferences(storage: Pick<Storage, "setItem">, prefs: Preferences) {
  storage.setItem(STORAGE_KEY, JSON.stringify(preferencesSchema.parse(prefs)));
}
