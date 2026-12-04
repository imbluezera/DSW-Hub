export interface DeviceConfigurator {
  readonly id: string;
  readonly name: string;
  readonly projectIds: readonly string[];
  readonly capabilities: readonly (
    | "axes"
    | "buttons"
    | "parameters"
    | "profiles"
    | "calibration"
    | "backup"
    | "diagnostics"
  )[];
}
// Registration requires a real protocol implementation and its own hardware validation.
export const validatedConfigurators: readonly DeviceConfigurator[] = [];
