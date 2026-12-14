import { z } from "zod";
import type { HardwareSnapshot } from "./hardware";
import { type WheelState, type WheelValues, wheelValuesSchema } from "./wheel";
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
  usagePage?: number;
  usage?: number;
  interfaceNumber?: number;
  physicalAddress?: string;
};
export type DiscoveryResult = { ports: PortInfo[]; devices: HardwareDevice[]; warnings: string[] };
export type SerialRecord = { time: string; direction: "rx" | "tx" | "system"; text: string };
export type LogChannel = "firmware" | "packages";
export type HubEvent =
  | { type: "log"; stream: "stdout" | "stderr" | "system"; text: string; time: string; channel?: LogChannel }
  | { type: "hardware"; snapshot: HardwareSnapshot }
  | { type: "serial"; record: SerialRecord }
  | { type: "serial-state"; path: string | null };
export type HubState = { serialPath: string | null; serialRecords: SerialRecord[] };
export type ArtifactCheck = {
  id: string;
  projectId: string;
  releaseId: string;
  variantId: string;
  name: string;
  size: number;
  sha256: string;
  status: "integrity-verified";
  message: string;
};
export const requestSchemas = {
  wheelConnect: z.object({ id: z.string().min(1).max(256) }).strict(),
  wheelDisconnect: z.object({}).strict(),
  wheelState: z.object({ slow: z.boolean() }).strict(),
  wheelRefresh: z.object({}).strict(),
  wheelApply: z.object({ values: wheelValuesSchema }).strict(),
  wheelCenter: z.object({}).strict(),
  wheelHid: z.object({ id: z.string().min(1).max(256) }).strict(),
  wheelStopHid: z.object({}).strict(),
  state: z.object({}).strict(),
  hardwareState: z.object({}).strict(),
  hardwareRefresh: z.object({}).strict(),
  copyHardwareDiagnostics: z.object({ sensitive: z.boolean() }).strict(),
  openOfficialRepository: z.object({}).strict(),
  openProjectResource: z
    .object({ projectId: z.string().max(80), index: z.number().int().min(-1).max(29) })
    .strict(),
  serialConnect: z
    .object({ path: z.string().min(1).max(256), baudRate: z.number().int().min(300).max(2000000) })
    .strict(),
  serialDisconnect: z.object({}).strict(),
  serialSend: z.object({ text: z.string().max(4096), ending: z.enum(["none", "lf", "cr", "crlf"]) }).strict(),
  serialClear: z.object({}).strict(),
  exportSerialLog: z.object({}).strict(),
  inspectArtifact: z
    .object({
      projectId: z.string().max(80),
      releaseId: z.string().max(80),
      options: z
        .record(z.string().max(80), z.string().max(80))
        .refine((value) => Object.keys(value).length <= 24),
      boardId: z.string().max(80),
      method: z.enum(["avrdude", "dfu-util", "esptool", "openocd"]),
    })
    .strict(),
} as const;
export type HubCommand = keyof typeof requestSchemas;
export type Reply<T> = { ok: true; value: T } | { ok: false; error: string };
export interface HubAPI {
  wheelConnect(id: string): Promise<WheelState>;
  wheelDisconnect(): Promise<WheelState>;
  wheelState(slow: boolean): Promise<WheelState>;
  wheelRefresh(): Promise<WheelState>;
  wheelApply(values: WheelValues): Promise<WheelState>;
  wheelCenter(): Promise<WheelState>;
  wheelHid(id: string): Promise<WheelState>;
  wheelStopHid(): Promise<WheelState>;
  state(): Promise<HubState>;
  hardwareState(): Promise<HardwareSnapshot>;
  hardwareRefresh(): Promise<HardwareSnapshot>;
  copyHardwareDiagnostics(sensitive: boolean): Promise<void>;
  serialConnect(path: string, baudRate: number): Promise<boolean>;
  serialDisconnect(): Promise<void>;
  serialSend(text: string, ending: "none" | "lf" | "cr" | "crlf"): Promise<void>;
  serialClear(): Promise<void>;
  exportSerialLog(): Promise<string | null>;
  inspectArtifact(selection: z.infer<typeof requestSchemas.inspectArtifact>): Promise<ArtifactCheck | null>;
  onEvent(callback: (event: HubEvent) => void): () => void;
  openOfficialRepository(): Promise<void>;
  openProjectResource(projectId: string, index: number): Promise<void>;
}
