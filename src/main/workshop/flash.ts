export type FlashMethod = "avrdude" | "dfu-util" | "st-link" | "openocd" | "esptool";
export interface FlashRequest {
  artifactId: string;
  boardFqbn: string;
  method: FlashMethod;
  deviceId: string;
}
export interface FlashAdapter {
  readonly id: FlashMethod;
  validate(request: FlashRequest): Promise<{ supported: boolean; reason?: string }>;
  upload(request: FlashRequest, signal: AbortSignal): Promise<void>;
}
// Intentionally empty. No upload endpoint exists in the preload or IPC router.
export const validatedFlashAdapters: readonly FlashAdapter[] = [];
