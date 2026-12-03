import type { Theme } from "./schema";

function luminance(hex: string) {
  const rgb = [hex.slice(1, 3), hex.slice(3, 5), hex.slice(5, 7)].map((v) => {
    const c = Number.parseInt(v, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
export function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function contrastWarnings(theme: Theme) {
  const t = theme.tokens;
  const pairs: [string, string, string, number][] = [
    ["Texto / fundo", t.foreground, t.background, 4.5],
    ["Texto / painel", t.foreground, t.surface, 4.5],
    ["Texto / elevado", t.foreground, t.elevated, 4.5],
    ["Texto secundário", t.mutedForeground, t.surface, 4.5],
    ["Botão principal", t.accentForeground, t.accent, 4.5],
    ["Foco / painel", t.focusRing, t.surface, 3],
    ...(["success", "warning", "error", "info"] as const).map(
      (key) => [key, t[key], t.surface, 4.5] as [string, string, string, number],
    ),
  ];
  return pairs
    .filter(([, a, b, min]) => contrast(a, b) < min)
    .map(([name, a, b, min]) => `${name}: ${contrast(a, b).toFixed(2)}:1 (recomendado ≥ ${min}:1).`);
}
