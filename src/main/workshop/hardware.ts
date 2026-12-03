import { SerialPort } from "serialport";
import type { DiscoveryResult, HardwareDevice, PortInfo } from "../../shared/workshop";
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
    }));
  }
}
export class DfuDiscoveryProvider implements DiscoveryProvider {
  readonly id = "usb-dfu";
  async discover(): Promise<HardwareDevice[]> {
    const { usb } = await import("usb");
    return (await usb.getDevices())
      .filter((device) =>
        device.configurations.some((config) =>
          config.interfaces.some(
            (iface: { alternates: { interfaceClass: number; interfaceSubclass: number }[] }) =>
              iface.alternates.some((alt) => alt.interfaceClass === 0xfe && alt.interfaceSubclass === 0x01),
          ),
        ),
      )
      .map((device) => ({
        kind: "dfu",
        vendorId: device.vendorId,
        productId: device.productId,
        path: `usb:${device.bus}:${device.address}`,
        manufacturer: device.manufacturerName ?? undefined,
        product: device.productName ?? undefined,
        serialNumber: device.serialNumber ?? undefined,
      }));
  }
}
export class HardwareDiscovery {
  constructor(
    readonly providers: DiscoveryProvider[] = [new HidDiscoveryProvider(), new DfuDiscoveryProvider()],
  ) {}
  async ports(): Promise<PortInfo[]> {
    return (await SerialPort.list()).map(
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
  async discover(): Promise<DiscoveryResult> {
    const warnings: string[] = [];
    let ports: PortInfo[] = [];
    try {
      ports = await this.ports();
    } catch (error) {
      warnings.push(`COM/serial: ${error instanceof Error ? error.message : String(error)}`);
    }
    const devices: HardwareDevice[] = [];
    for (const provider of this.providers) {
      try {
        devices.push(...(await provider.discover()));
      } catch (error) {
        warnings.push(
          `${provider.id}: ${error instanceof Error ? error.message : String(error)}. Nenhum driver foi alterado.`,
        );
      }
    }
    return { ports, devices, warnings };
  }
}
