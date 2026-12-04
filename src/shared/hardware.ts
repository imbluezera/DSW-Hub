export type HardwareCategory = "game" | "serial" | "dfu" | "programmer" | "other";
export type HardwareSource = "serial" | "hid" | "usb";
export type SourceState = "starting" | "ready" | "error";
export type HardwareInterface = {
  id: string;
  groupId: string;
  grouping: "descriptor-serial" | "usb-address" | "unresolved";
  category: HardwareCategory;
  transport: HardwareSource;
  name?: string;
  manufacturer?: string;
  vendorId?: number;
  productId?: number;
  path?: string;
  serialNumber?: string;
  pnpId?: string;
  usagePage?: number;
  usage?: number;
  interfaceNumber?: number;
  connected: boolean;
  lastSeen: string;
};
export type HardwareSnapshot = {
  revision: number;
  monitoring: boolean;
  observedAt: string | null;
  sources: Record<HardwareSource, SourceState>;
  interfaces: HardwareInterface[];
  warnings: string[];
};
export const emptyHardwareSnapshot = (): HardwareSnapshot => ({
  revision: 0,
  monitoring: false,
  observedAt: null,
  sources: { serial: "starting", hid: "starting", usb: "starting" },
  interfaces: [],
  warnings: [],
});
export const hardwareCategoryLabels: Record<HardwareCategory, string> = {
  game: "Controladores de jogos",
  serial: "Portas seriais",
  dfu: "Dispositivos DFU",
  programmer: "Programadores",
  other: "Outras interfaces",
};
export function isGameController(usagePage?: number, usage?: number) {
  return usagePage === 1 && (usage === 4 || usage === 5 || usage === 8);
}
export function hardwareCounts(snapshot: HardwareSnapshot) {
  const counts: Record<HardwareCategory, number> = { game: 0, serial: 0, dfu: 0, programmer: 0, other: 0 };
  for (const item of snapshot.interfaces)
    if (item.connected && snapshot.sources[item.transport] === "ready") counts[item.category]++;
  return counts;
}
export function hexId(value?: number) {
  return value === undefined ? "Não informado" : value.toString(16).padStart(4, "0").toUpperCase();
}
export function hardwareDiagnostics(snapshot: HardwareSnapshot, sensitive = false): string {
  return JSON.stringify(
    {
      schemaVersion: 1,
      monitoring: snapshot.monitoring,
      observedAt: snapshot.observedAt,
      sources: snapshot.sources,
      counts: hardwareCounts(snapshot),
      interfaces: snapshot.interfaces.map(({ id, groupId, path, serialNumber, pnpId, ...item }) => ({
        ...item,
        ...(sensitive
          ? { id, groupId, path, serialNumber, pnpId }
          : { identifiers: "Ocultos", port: item.transport === "serial" ? path : undefined }),
      })),
      warnings: sensitive
        ? snapshot.warnings
        : snapshot.warnings.map(() => "Provider indisponível; detalhes potencialmente sensíveis ocultos."),
    },
    null,
    2,
  );
}
