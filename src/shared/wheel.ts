import { z } from "zod";
import type { HardwareInterface } from "./hardware";

// Public OpenFFBoard 1.17.1 commands, restricted by the Standard exp2 allowlist.
export const wheelFields = [
  ["axis.degrees", "Rotação (°)", 90, 2160],
  ["axis.invert", "Inversão (0/1)", 0, 1],
  ["axis.power", "Ganho geral (contagens)", 0, 32767],
  ["axis.esgain", "Batente", 0, 255],
  ["axis.idlespring", "Mola em repouso", 0, 255],
  ["axis.fxratio", "Proporção dos efeitos", 0, 255],
  ["axis.axisdamper", "Amortecimento independente", 0, 255],
  ["axis.axisfriction", "Atrito independente", 0, 255],
  ["axis.axisinertia", "Inércia independente", 0, 255],
  ["axis.filterProfile_id", "Perfil de filtro de movimento (0–3)", 0, 3],
  ["fx.spring", "Ganho de mola", 0, 255],
  ["fx.damper", "Ganho de amortecimento", 0, 255],
  ["fx.friction", "Ganho de atrito", 0, 255],
  ["fx.inertia", "Ganho de inércia", 0, 255],
  ["fx.filterCfFreq", "Filtro de força constante (Hz)", 1, 499],
  ["fx.filterCfQ", "Filtro de força constante (Q × 100)", 1, 127],
  ["fx.filterProfile_id", "Perfil de efeitos (0 padrão / 1 personalizado)", 0, 1],
  ["fx.damper_f", "Filtro de amortecimento (Hz)", 1, 499],
  ["fx.damper_q", "Filtro de amortecimento (Q × 100)", 1, 127],
  ["fx.friction_f", "Filtro de atrito (Hz)", 1, 499],
  ["fx.friction_q", "Filtro de atrito (Q × 100)", 1, 127],
  ["fx.inertia_f", "Filtro de inércia (Hz)", 1, 499],
  ["fx.inertia_q", "Filtro de inércia (Q × 100)", 1, 127],
  ["apin.mask", "ADC locais · máscara de canais", 0, 63],
  ["apin.filter", "ADC locais · filtro (0/1)", 0, 1],
  ["adsAnalog.inputs", "ADS1115 · canais", 1, 4],
  ["adsAnalog.gain", "ADS1115 · índice de ganho", 0, 5],
  ["adsAnalog.rate", "ADS1115 · índice de taxa", 0, 7],
  ["adsAnalog.diff", "ADS1115 · diferencial (0/1)", 0, 1],
  ...Array.from(
    { length: 7 },
    (_, i) => [`dswinput.map?${i}`, `Eixo auxiliar ${i + 1} · canal 0–9`, 0, 9] as const,
  ),
  ...(["apin", "adsAnalog"] as const).flatMap((source) =>
    Array.from({ length: source === "apin" ? 6 : 4 }, (_, i) =>
      (["min", "max"] as const).map(
        (edge) => [`${source}.${edge}?${i}`, `${source} · canal ${i} · ${edge}`, -32767, 32767] as const,
      ),
    ).flat(),
  ),
] as const;
export type WheelValues = Record<string, number>;
export const wheelValuesSchema = z.record(z.string().max(64), z.number().int()).superRefine((values, ctx) => {
  if (!Object.keys(values).length || Object.keys(values).length > wheelFields.length)
    ctx.addIssue({ code: "custom", message: "Configuração vazia ou excessiva." });
  for (const [key, value] of Object.entries(values)) {
    if (key.includes(".min?")) {
      const max = values[key.replace(".min?", ".max?")];
      if (max !== undefined && value >= max)
        ctx.addIssue({ code: "custom", message: "Calibração requer mínimo menor que máximo." });
    }
    const field = wheelFields.find(([id]) => id === key);
    if (!field || value < field[2] || value > field[3])
      ctx.addIssue({ code: "custom", message: `Configuração inválida: ${key}` });
  }
});
export const wheelProfileSchema = z
  .object({
    schemaVersion: z.literal(1),
    firmware: z.literal("0.4.0-exp2"),
    name: z.string().trim().min(1).max(60),
    values: wheelValuesSchema,
  })
  .strict();
export type WheelProfile = z.infer<typeof wheelProfileSchema>;
export type WheelState = {
  connected: boolean;
  identified: boolean;
  busy: boolean;
  identity: string;
  values: WheelValues;
  diagnostics: Record<string, string>;
  axes: number[];
  buttons: boolean[];
  inputAt: number | null;
  hid: string;
  error: string;
  updatedAt: number | null;
};
export const emptyWheelState = (): WheelState => ({
  connected: false,
  identified: false,
  busy: false,
  identity: "",
  values: {},
  diagnostics: {},
  axes: [],
  buttons: [],
  inputAt: null,
  hid: "Leitura HID não iniciada",
  error: "",
  updatedAt: null,
});
export function wheelCandidate(item: HardwareInterface) {
  return item.connected && item.vendorId === 0x303a && item.productId === 0x4005;
}
export function readCommand(key: string) {
  return key.includes("?") ? key : `${key}?`;
}
export function writeCommand(key: string, value: number) {
  const [name, address] = key.split("?");
  return `${name}=${value}${address === undefined ? "" : `?${address}`}`;
}
export function decodeWheelReport(data: Uint8Array) {
  if (data.length !== 25 || data[0] !== 1) return null;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return {
    axes: Array.from({ length: 8 }, (_, i) => view.getInt16(9 + i * 2, true)),
    buttons: Array.from({ length: 64 }, (_, i) => !!(data[1 + Math.floor(i / 8)] & (1 << (i % 8)))),
  };
}
