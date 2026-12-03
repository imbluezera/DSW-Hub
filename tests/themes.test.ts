import { describe, expect, it } from "vitest";
import {
  defaults,
  readPreferences,
  STORAGE_KEY,
  writePreferences,
} from "../src/renderer/storage/preferences";
import { contrast, contrastWarnings } from "../src/renderer/themes/contrast";
import { defaultTheme, officialThemes } from "../src/renderer/themes/official";
import { MAX_THEME_BYTES, parseTheme, serializeTheme, themeSchema } from "../src/renderer/themes/schema";

describe("untrusted theme boundary", () => {
  it("validates all six official themes and round trips their exports", () => {
    expect(officialThemes).toHaveLength(6);
    for (const t of officialThemes) {
      expect(themeSchema.parse(t)).toEqual(t);
      expect(parseTheme(serializeTheme(t))).toEqual(t);
    }
  });
  it.each(["#fff", "red", "url(javascript:alert(1))", "var(--foo)", "#GG0000", "<script>alert(1)</script>"])(
    "rejects arbitrary color payload %s",
    (color) => {
      expect(() =>
        parseTheme(JSON.stringify({ ...defaultTheme, tokens: { ...defaultTheme.tokens, accent: color } })),
      ).toThrow();
    },
  );
  it("rejects unknown keys including prototype and CSS injection", () => {
    for (const property of ["css", "html", "__proto__", "command"]) {
      const data = JSON.parse(serializeTheme(defaultTheme));
      Object.defineProperty(data, property, { value: "payload", enumerable: true });
      expect(() => parseTheme(JSON.stringify(data))).toThrow();
    }
  });
  it("rejects unexpected token keys and missing tokens", () => {
    expect(() =>
      parseTheme(JSON.stringify({ ...defaultTheme, tokens: { ...defaultTheme.tokens, custom: "red" } })),
    ).toThrow();
    const { accent: _, ...tokens } = defaultTheme.tokens;
    expect(() => parseTheme(JSON.stringify({ ...defaultTheme, tokens }))).toThrow();
  });
  it("rejects unsupported versions, bad JSON, oversized input and invalid metadata", () => {
    expect(() => parseTheme("{")).toThrow("JSON inválido");
    expect(() => parseTheme(" ".repeat(MAX_THEME_BYTES + 1))).toThrow("32 KB");
    for (const mutation of [
      { schemaVersion: 2 },
      { name: "" },
      { version: "latest" },
      { appearance: "auto" },
      { id: "../path" },
    ])
      expect(() => parseTheme(JSON.stringify({ ...defaultTheme, ...mutation }))).toThrow();
  });
});
describe("contrast", () => {
  it("all official combinations meet contrast thresholds", () => {
    for (const theme of officialThemes) expect(contrastWarnings(theme)).toEqual([]);
  });
  it("matches known WCAG ratios", () => {
    expect(contrast("#000000", "#FFFFFF")).toBe(21);
    expect(contrast("#FFFFFF", "#FFFFFF")).toBe(1);
  });
  it("flags unreadable text", () => {
    expect(
      contrastWarnings({
        ...defaultTheme,
        tokens: { ...defaultTheme.tokens, foreground: defaultTheme.tokens.background },
      }).some((s) => s.startsWith("Texto / fundo")),
    ).toBe(true);
  });
  it("official safety colors remain legible", () => {
    for (const theme of officialThemes)
      for (const key of ["success", "warning", "error", "info"] as const)
        expect(contrast(theme.tokens[key], theme.tokens.surface)).toBeGreaterThanOrEqual(4.5);
  });
});
describe("local preferences", () => {
  it("round trips theme, custom collection, banner and sidebar preferences", () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    };
    const prefs = {
      ...defaults,
      activeTheme: "my-theme",
      customThemes: [{ ...defaultTheme, id: "my-theme" }],
      sidebarCollapsed: true,
      banner: { ...defaults.banner, mode: "rotation" as const },
    };
    writePreferences(storage, prefs);
    expect(data.has(STORAGE_KEY)).toBe(true);
    expect(readPreferences(storage).value).toEqual(prefs);
  });
  it("recovers from corrupt and unavailable storage", () => {
    for (const storage of [
      { getItem: () => "{broken" },
      {
        getItem: () => {
          throw new Error("denied");
        },
      },
    ]) {
      const result = readPreferences(storage);
      expect(result.value).toEqual(defaults);
      expect(result.error).not.toBe("");
    }
  });
});
