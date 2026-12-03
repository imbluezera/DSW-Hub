import { z } from "zod";

export const relativeFileSchema = z
  .string()
  .min(1)
  .max(240)
  .refine((value) => {
    if (
      value.includes("\\") ||
      value.startsWith("/") ||
      value.includes(":") ||
      [...value].some((char) => char.charCodeAt(0) < 32)
    )
      return false;
    return value
      .split("/")
      .every(
        (part) =>
          part &&
          part !== "." &&
          part !== ".." &&
          !/[<>"|?*]|[. ]$/.test(part) &&
          !/^(con|conin\$|conout\$|prn|aux|nul|clock\$|com[0-9¹²³]|lpt[0-9¹²³])(?:\s*\.|\s*$)/i.test(part),
      );
  }, "Caminho relativo inválido.");
export const fqbnSchema = z
  .string()
  .max(2048)
  .regex(/^[\w-]+:[\w-]+:[\w-]+(?::[\w-]+=[\w.-]+(?:,[\w-]+=[\w.-]+)*)?$/);
export const coreSpecSchema = z.string().regex(/^[\w-]+:[\w-]+@\d+\.\d+\.\d+(?:[-\w.]*)?$/);
export const coreIdSchema = z
  .string()
  .max(160)
  .regex(/^[\w-]+:[\w-]+$/);
export const indexUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        !!url.hostname &&
        !url.username &&
        !url.password &&
        !url.hash &&
        !/\s/.test(value)
      );
    } catch {
      return false;
    }
  }, "Use uma URL HTTPS válida, sem credenciais ou fragmento.");
export const indexUrlsSchema = z
  .array(indexUrlSchema)
  .max(20)
  .refine(
    (urls) => new Set(urls.map((url) => new URL(url).href)).size === urls.length,
    "Remova URLs duplicadas.",
  );
export const suggestedBoardIndexes = [
  {
    name: "STM32duino",
    url: "https://github.com/stm32duino/BoardManagerFiles/raw/main/package_stmicroelectronics_index.json",
  },
  { name: "ESP32", url: "https://espressif.github.io/arduino-esp32/package_esp32_index.json" },
] as const;
export const librarySpecSchema = z
  .string()
  .max(160)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9 _.,+-]*@\d+[a-zA-Z0-9._-]*$/);
export const requestSchemas = {
  state: z.object({}).strict(),
  openProject: z.object({}).strict(),
  newSketch: z.object({ name: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,47}$/) }).strict(),
  refreshFiles: z.object({}).strict(),
  readFile: z.object({ path: relativeFileSchema }).strict(),
  saveFile: z
    .object({
      path: relativeFileSchema,
      text: z.string().max(2 * 1024 * 1024),
      hash: z.string().regex(/^[a-f0-9]{64}$/),
    })
    .strict(),
  createFile: z.object({ path: relativeFileSchema }).strict(),
  dirty: z.object({ paths: z.array(relativeFileSchema).max(100) }).strict(),
  trust: z.object({ trusted: z.boolean() }).strict(),
  detectTool: z.object({}).strict(),
  selectTool: z.object({}).strict(),
  updateIndexes: z.object({}).strict(),
  boards: z.object({}).strict(),
  boardDetails: z.object({ fqbn: fqbnSchema }).strict(),
  indexUrls: z.object({}).strict(),
  setIndexUrls: z.object({ urls: indexUrlsSchema }).strict(),
  cores: z.object({ query: z.string().max(100) }).strict(),
  installCore: z.object({ spec: coreSpecSchema }).strict(),
  removeCore: z.object({ id: coreIdSchema }).strict(),
  libraries: z.object({ query: z.string().max(100) }).strict(),
  installLibrary: z.object({ spec: librarySpecSchema }).strict(),
  build: z.object({ fqbn: fqbnSchema, configuration: z.enum(["release", "debug"]) }).strict(),
  cancel: z.object({}).strict(),
  exportArtifacts: z.object({}).strict(),
  exportBuildLog: z.object({}).strict(),
  exportPackageLog: z.object({}).strict(),
  selectFirmware: z.object({}).strict(),
  discovery: z.object({}).strict(),
  serialConnect: z
    .object({ path: z.string().min(1).max(256), baudRate: z.number().int().min(300).max(2000000) })
    .strict(),
  serialDisconnect: z.object({}).strict(),
  serialSend: z.object({ text: z.string().max(4096), ending: z.enum(["none", "lf", "cr", "crlf"]) }).strict(),
  serialClear: z.object({}).strict(),
  exportSerialLog: z.object({}).strict(),
} as const;
export type WorkshopCommand = keyof typeof requestSchemas;
export type FileEntry = { path: string; size: number };
export type Project = {
  id: string;
  name: string;
  root: string;
  mode: "arduino" | "project" | "flash";
  system: "arduino" | "platformio" | "cmake" | "make" | "unknown";
  trusted: boolean;
  files: FileEntry[];
  truncated: boolean;
};
export type SourceFile = { path: string; text: string; hash: string };
export type Board = { name: string; fqbn: string };
export type Core = { id: string; name: string; installed: string; latest: string; versions: string[] };
export type BoardOption = {
  id: string;
  label: string;
  values: { value: string; label: string; selected: boolean }[];
};
export type BoardDetails = { fqbn: string; name: string; options: BoardOption[] };
export function configuredFqbn(details: BoardDetails, override: Record<string, string> = {}): string {
  const options = details.options.map((option) => {
    const value =
      override[option.id] ?? option.values.find((item) => item.selected)?.value ?? option.values[0]?.value;
    if (!value || !option.values.some((item) => item.value === value))
      throw new Error(`Valor inválido para ${option.label}.`);
    return `${option.id}=${value}`;
  });
  return fqbnSchema.parse(
    `${details.fqbn.split(":").slice(0, 3).join(":")}${options.length ? `:${options.join(",")}` : ""}`,
  );
}
export type LogChannel = "build" | "packages";
export type Library = { name: string; installed: string; latest: string };
export type ToolInfo = { id: "arduino-cli"; path: string; version: string; sha256: string; managed: false };
export type MemoryUsage = { kind: "flash" | "ram"; used: number; total: number };
export type BuildDiagnostic = {
  file?: string;
  line?: number;
  column?: number;
  severity: "error" | "warning";
  message: string;
};
export type Artifact = { name: string; size: number };
export type FirmwareFile = { name: string; path: string; size: number; sha256: string };
export type BuildResult = {
  id: string;
  status: "success" | "failed" | "cancelled";
  exitCode: number | null;
  durationMs: number;
  artifacts: Artifact[];
  memory: MemoryUsage[];
  diagnostics: BuildDiagnostic[];
  fqbn: string;
};
export type PortInfo = {
  path: string;
  manufacturer?: string;
  serialNumber?: string;
  vendorId?: string;
  productId?: string;
  pnpId?: string;
};
export type HardwareDevice = {
  kind: "hid" | "dfu" | "programmer";
  path?: string;
  vendorId?: number;
  productId?: number;
  manufacturer?: string;
  product?: string;
  serialNumber?: string;
};
export type DiscoveryResult = { ports: PortInfo[]; devices: HardwareDevice[]; warnings: string[] };
export type SerialRecord = { time: string; direction: "rx" | "tx" | "system"; text: string };
export type WorkshopEvent =
  | { type: "log"; stream: "stdout" | "stderr" | "system"; text: string; time: string; channel?: LogChannel }
  | { type: "boards-changed" }
  | { type: "serial"; record: SerialRecord }
  | { type: "serial-state"; path: string | null };
export type WorkshopState = {
  project: Project | null;
  tool: ToolInfo | null;
  busy: boolean;
  serialPath: string | null;
  serialRecords: SerialRecord[];
  lastBuild: BuildResult | null;
};
export type Reply<T> = { ok: true; value: T } | { ok: false; error: string };
export interface WorkshopAPI {
  state(): Promise<WorkshopState>;
  openProject(): Promise<Project | null>;
  newSketch(name: string): Promise<Project | null>;
  refreshFiles(): Promise<Project>;
  readFile(path: string): Promise<SourceFile>;
  saveFile(path: string, text: string, hash: string): Promise<SourceFile>;
  createFile(path: string): Promise<SourceFile>;
  dirty(paths: string[]): Promise<void>;
  trust(trusted: boolean): Promise<Project>;
  detectTool(): Promise<ToolInfo | null>;
  selectTool(): Promise<ToolInfo | null>;
  updateIndexes(): Promise<void>;
  boards(): Promise<Board[]>;
  boardDetails(fqbn: string): Promise<BoardDetails>;
  indexUrls(): Promise<string[]>;
  setIndexUrls(urls: string[]): Promise<boolean>;
  cores(query: string): Promise<Core[]>;
  installCore(spec: string): Promise<boolean>;
  removeCore(id: string): Promise<boolean>;
  libraries(query: string): Promise<Library[]>;
  installLibrary(spec: string): Promise<boolean>;
  build(fqbn: string, configuration: "release" | "debug"): Promise<BuildResult>;
  cancel(): Promise<boolean>;
  exportArtifacts(): Promise<string | null>;
  exportBuildLog(): Promise<string | null>;
  exportPackageLog(): Promise<string | null>;
  selectFirmware(): Promise<FirmwareFile | null>;
  discovery(): Promise<DiscoveryResult>;
  serialConnect(path: string, baudRate: number): Promise<boolean>;
  serialDisconnect(): Promise<void>;
  serialSend(text: string, ending: "none" | "lf" | "cr" | "crlf"): Promise<void>;
  serialClear(): Promise<void>;
  exportSerialLog(): Promise<string | null>;
  onEvent(callback: (event: WorkshopEvent) => void): () => void;
}

export const blinkSource = `// DSW Workshop — Blink fixture (MIT). No device required for compilation.\nvoid setup() {\n  pinMode(LED_BUILTIN, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(LED_BUILTIN, HIGH);\n  delay(1000);\n  digitalWrite(LED_BUILTIN, LOW);\n  delay(1000);\n}\n`;
