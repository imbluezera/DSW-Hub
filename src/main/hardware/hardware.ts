import { createHash, randomUUID } from "node:crypto";
import { SerialPort } from "serialport";
import type { DiscoveryResult, HardwareDevice, PortInfo } from "../../shared/api";
import {
  emptyHardwareSnapshot,
  type HardwareInterface,
  type HardwareSnapshot,
  isGameController,
} from "../../shared/hardware";
export interface DiscoveryProvider {
  readonly id: string;
  discover(): Promise<HardwareDevice[]>;
}
export class HidDiscoveryProvider implements DiscoveryProvider {
  readonly id = "hid";
  async discover(): Promise<HardwareDevice[]> {
    const hid = await import("node-hid");
    return (await hid.devicesAsync()).map((device) => ({
      kind: "hid",
      path: device.path,
      vendorId: device.vendorId,
      productId: device.productId,
      manufacturer: device.manufacturer,
      product: device.product,
      serialNumber: device.serialNumber,
      usagePage: device.usagePage,
      usage: device.usage,
      interfaceNumber: device.interface !== undefined && device.interface >= 0 ? device.interface : undefined,
    }));
  }
}
export class DfuDiscoveryProvider implements DiscoveryProvider {
  readonly id = "usb-dfu";
  async discover(): Promise<HardwareDevice[]> {
    const { usb } = await import("usb");
    return (await usb.getDevices()).flatMap((device): HardwareDevice[] => {
      const physicalAddress = `usb:${device.bus}:${device.address}`;
      const base = {
        vendorId: device.vendorId,
        productId: device.productId,
        physicalAddress,
        manufacturer: device.manufacturerName ?? undefined,
        product: device.productName ?? undefined,
        serialNumber: device.serialNumber ?? undefined,
      };
      const numbers = new Set(
        device.configurations.flatMap((config) =>
          (
            config.interfaces as {
              interfaceNumber: number;
              alternates: { interfaceClass: number; interfaceSubclass: number }[];
            }[]
          )
            .filter((iface) =>
              iface.alternates.some((alt) => alt.interfaceClass === 0xfe && alt.interfaceSubclass === 1),
            )
            .map((iface) => iface.interfaceNumber),
        ),
      );
      const found: HardwareDevice[] = [...numbers].map((number) => ({
        ...base,
        kind: "dfu",
        interfaceNumber: number,
        path: `${physicalAddress}:if${number}`,
      }));
      // Descriptor-based identification only. No MCU inference or claim of validated flashing support.
      if (
        device.vendorId === 0x0483 &&
        /STMicroelectronics/i.test(base.manufacturer ?? "") &&
        /ST-?LINK/i.test(base.product ?? "")
      )
        found.push({ ...base, kind: "programmer", path: physicalAddress });
      return found;
    });
  }
}
export class HardwareDiscovery {
  snapshot: HardwareSnapshot = emptyHardwareSnapshot();
  private pending: Promise<HardwareSnapshot> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private readonly salt = randomUUID();
  private inFlight = new Map<string, Promise<unknown>>();
  private publish: (snapshot: HardwareSnapshot) => void = () => {};
  constructor(
    readonly providers: DiscoveryProvider[] = [new HidDiscoveryProvider(), new DfuDiscoveryProvider()],
    private listPorts: () => Promise<PortInfo[]> = () => SerialPort.list(),
    private interval = 2500,
    private timeout = 3000,
  ) {}
  async ports(): Promise<PortInfo[]> {
    return (await this.listPorts()).map(
      ({ path, manufacturer, serialNumber, vendorId, productId, pnpId }) => ({
        path,
        manufacturer,
        serialNumber,
        vendorId,
        productId,
        pnpId,
      }),
    );
  }
  start(publish: (snapshot: HardwareSnapshot) => void) {
    if (this.running) return;
    this.running = true;
    this.publish = publish;
    const poll = async () => {
      try {
        await this.refresh();
      } catch (error) {
        this.snapshot = {
          ...this.snapshot,
          sources: { serial: "error", hid: "error", usb: "error" },
          warnings: [`Falha no monitor: ${String(error).slice(0, 600)}`],
        };
        this.publish(this.snapshot);
      }
      if (this.running) {
        this.timer = setTimeout(() => void poll(), this.interval);
        this.timer.unref();
      }
    };
    void poll();
  }
  stop() {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.snapshot = { ...this.snapshot, monitoring: false };
  }
  refresh(): Promise<HardwareSnapshot> {
    if (this.pending) return this.pending;
    this.pending = this.scan().finally(() => {
      this.pending = null;
    });
    return this.pending;
  }
  private async scan(): Promise<HardwareSnapshot> {
    const observedAt = new Date().toISOString();
    const warnings: string[] = [];
    const sources: HardwareSnapshot["sources"] = { serial: "error", hid: "error", usb: "error" };
    let ports: PortInfo[] = [];
    const devices: HardwareDevice[] = [];
    try {
      ports = await this.bounded("serial", () => this.ports());
      sources.serial = "ready";
    } catch (error) {
      warnings.push(`Serial: ${String(error).slice(0, 600)}`);
    }
    for (const provider of this.providers) {
      const source = provider.id === "hid" ? "hid" : "usb";
      try {
        devices.push(...(await this.bounded(provider.id, () => provider.discover())));
        sources[source] = "ready";
      } catch (error) {
        warnings.push(`${source}: ${String(error).slice(0, 600)}`);
      }
    }
    const identify = (value: string) =>
      createHash("sha256").update(`${this.salt}:${value}`).digest("hex").slice(0, 24);
    const current = normalizeInterfaces({ ports, devices, warnings }, observedAt, identify);
    // A failed provider is unknown, not a physical disconnect. Retain last observations as stale.
    for (const old of this.snapshot.interfaces) if (sources[old.transport] === "error") current.push(old);
    const present = new Set(current.map((item) => item.id));
    const disconnected = this.snapshot.interfaces
      .filter((item) => !present.has(item.id) && sources[item.transport] === "ready")
      .map((item) => ({ ...item, connected: false }));
    this.snapshot = {
      revision: this.snapshot.revision + 1,
      monitoring: this.running,
      observedAt,
      sources,
      interfaces: [...current, ...disconnected].slice(0, 512),
      warnings,
    };
    this.publish(this.snapshot);
    return this.snapshot;
  }
  private async bounded<T>(key: string, query: () => Promise<T>): Promise<T> {
    let pending = this.inFlight.get(key) as Promise<T> | undefined;
    if (!pending) {
      pending = Promise.resolve().then(query);
      this.inFlight.set(key, pending);
      const release = () => this.inFlight.delete(key);
      void pending.then(release, release);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        pending,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new Error("Tempo limite na enumeração passiva.")), this.timeout);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
export function normalizeInterfaces(
  result: DiscoveryResult,
  time: string,
  identify: (value: string) => string,
): HardwareInterface[] {
  const items: HardwareInterface[] = [];
  const id = (value: string) => identify(value);
  const group = (item: HardwareInterface, physicalAddress?: string) => {
    if (
      item.vendorId !== undefined &&
      item.productId !== undefined &&
      item.serialNumber &&
      item.serialNumber.length >= 3 &&
      !/^0+$/.test(item.serialNumber)
    ) {
      item.groupId = id(`serial:${item.vendorId}:${item.productId}:${item.serialNumber}`);
      item.grouping = "descriptor-serial";
    } else if (physicalAddress) {
      item.groupId = id(physicalAddress);
      item.grouping = "usb-address";
    } else {
      item.groupId = item.id;
      item.grouping = "unresolved";
    }
  };
  for (const port of result.ports) {
    const item: HardwareInterface = {
      id: id(`serial:${port.path}:${port.vendorId}:${port.productId}:${port.serialNumber}:${port.pnpId}`),
      groupId: "",
      grouping: "unresolved",
      category: "serial",
      transport: "serial",
      path: port.path,
      name: port.manufacturer,
      manufacturer: port.manufacturer,
      serialNumber: port.serialNumber,
      pnpId: port.pnpId,
      vendorId:
        port.vendorId && /^[a-f\d]{4}$/i.test(port.vendorId) ? Number.parseInt(port.vendorId, 16) : undefined,
      productId:
        port.productId && /^[a-f\d]{4}$/i.test(port.productId)
          ? Number.parseInt(port.productId, 16)
          : undefined,
      connected: true,
      lastSeen: time,
    };
    group(item);
    items.push(item);
  }
  for (const [index, device] of result.devices.entries()) {
    const item: HardwareInterface = {
      id: id(
        `${device.kind}:${device.path ?? `${device.vendorId}:${device.productId}:${device.serialNumber}:${index}`}:${device.usagePage}:${device.usage}:${device.interfaceNumber}`,
      ),
      groupId: "",
      grouping: "unresolved",
      category:
        device.kind === "hid"
          ? isGameController(device.usagePage, device.usage)
            ? "game"
            : "other"
          : device.kind,
      transport: device.kind === "hid" ? "hid" : "usb",
      name: device.product,
      manufacturer: device.manufacturer,
      vendorId: device.vendorId,
      productId: device.productId,
      path: device.path,
      serialNumber: device.serialNumber,
      usagePage: device.usagePage,
      usage: device.usage,
      interfaceNumber: device.interfaceNumber,
      connected: true,
      lastSeen: time,
    };
    group(item, device.physicalAddress);
    items.push(item);
  }
  return [...new Map(items.map((item) => [item.id, item])).values()];
}
