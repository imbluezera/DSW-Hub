import { z } from "zod";
export const tokenNames = [
  "background",
  "surface",
  "elevated",
  "foreground",
  "mutedForeground",
  "accent",
  "accentForeground",
  "border",
  "input",
  "hover",
  "selection",
  "focusRing",
  "success",
  "warning",
  "error",
  "info",
] as const;
export type TokenName = (typeof tokenNames)[number];
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use uma cor HEX de 6 dígitos (#RRGGBB).");
export const tokensSchema = z
  .object(Object.fromEntries(tokenNames.map((key) => [key, hex])) as Record<TokenName, typeof hex>)
  .strict();
export const themeSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
    name: z.string().trim().min(1).max(60),
    author: z.string().max(100),
    description: z.string().max(500),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    appearance: z.enum(["dark", "light"]),
    tokens: tokensSchema,
  })
  .strict();
export type Theme = z.infer<typeof themeSchema>;
export const MAX_THEME_BYTES = 32 * 1024;
export function parseTheme(text: string): Theme {
  if (new TextEncoder().encode(text).length > MAX_THEME_BYTES)
    throw new Error("O arquivo excede o limite de 32 KB.");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("JSON inválido. Verifique o conteúdo do arquivo .dswtheme.");
  }
  const result = themeSchema.safeParse(data);
  if (!result.success)
    throw new Error(
      `Tema inválido: ${result.error.issues.map((i) => `${i.path.join(".") || "arquivo"}: ${i.message}`).join("; ")}`,
    );
  return result.data;
}
export function serializeTheme(theme: Theme): string {
  return JSON.stringify(themeSchema.parse(theme), null, 2);
}
