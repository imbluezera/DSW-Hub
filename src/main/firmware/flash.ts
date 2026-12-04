export type FlashMethod = "avrdude" | "dfu-util" | "openocd" | "esptool";
export interface FlashRequest {
  artifactId: string;
  projectId: string;
  boardId: string;
  method: FlashMethod;
  deviceId: string;
}
export interface FlashToolIdentity {
  id: FlashMethod;
  version: string;
  sha256: string;
  source: string;
}
export interface FlashProgress {
  phase: "prepare" | "write" | "verify";
  completed?: number;
  total?: number;
  message: string;
}
export interface FlashAdapter {
  readonly id: FlashMethod;
  validate(request: FlashRequest): Promise<{ supported: boolean; reason?: string }>;
  upload(request: FlashRequest, signal: AbortSignal): Promise<void>;
}
// Intentionally empty. No upload endpoint exists in the preload or IPC router.
export const validatedFlashAdapters: readonly FlashAdapter[] = [];
