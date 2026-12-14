import type { HubEvent, HubState } from "../shared/api";
import { FirmwareManager } from "./firmware/manager";
import { HardwareDiscovery } from "./hardware/hardware";
import { PortRegistry, SerialMonitorService } from "./hardware/serial";
import { WheelStandard } from "./hardware/wheel";
export class HubController {
  readonly hardware = new HardwareDiscovery();
  readonly ports = new PortRegistry();
  readonly serial: SerialMonitorService;
  readonly wheel: WheelStandard;
  readonly firmware = new FirmwareManager();
  constructor(
    private emit: (event: HubEvent) => void,
    private confirm: (title: string, detail: string) => Promise<boolean>,
  ) {
    this.serial = new SerialMonitorService(this.ports, emit, async () => {
      const snapshot = await this.hardware.refresh();
      if (snapshot.sources.serial !== "ready")
        throw new Error("Enumeração serial indisponível. Tente atualizar antes de conectar.");
      return snapshot.interfaces
        .filter((item) => item.transport === "serial" && item.connected)
        .map((item) => ({ path: item.path as string }));
    });
    this.wheel = new WheelStandard(this.serial, () => this.hardware.snapshot);
  }
  start() {
    this.hardware.start((snapshot) => {
      this.emit({ type: "hardware", snapshot });
      if (snapshot.sources.serial === "ready")
        void this.serial
          .reconcile(
            snapshot.interfaces
              .filter((item) => item.transport === "serial" && item.connected)
              .map((item) => item.path as string),
          )
          .then(() => this.wheel.reconcile())
          .catch((error) =>
            this.emit({
              type: "serial",
              record: {
                direction: "system",
                time: new Date().toISOString(),
                text: `Falha ao encerrar porta removida: ${String(error)}`,
              },
            }),
          );
    });
  }
  state(): HubState {
    return { serialPath: this.serial.path, serialRecords: this.serial.records };
  }
  async connect(path: string, baud: number) {
    if (
      !(await this.confirm(
        "Conectar porta serial",
        `Conectar a ${path} em ${baud} baud?\nAbrir a porta pode reiniciar a placa por DTR/RTS. Confirme sua identidade. Nenhum texto será enviado automaticamente.`,
      ))
    )
      return false;
    await this.serial.connect(path, baud);
    return true;
  }
  async shutdown() {
    this.hardware.stop();
    await this.wheel.disconnect();
    await this.serial.shutdown();
  }
}
