import { describe, expect, it, vi } from "vitest";
import { HardwareDiscovery, normalizeInterfaces } from "../src/main/hardware/hardware";
import { sampleGamepad } from "../src/renderer/hardware/controllers";
import type { PortInfo } from "../src/shared/api";
import {
  emptyHardwareSnapshot,
  hardwareCounts,
  hardwareDiagnostics,
  isGameController,
} from "../src/shared/hardware";

describe("Hardware Manager — injected discovery fixtures, no physical writes", () => {
  it("classifies only game usages and correlates interfaces without merging by MCU or VID/PID alone", () => {
    const interfaces = normalizeInterfaces(
      {
        ports: [{ path: "COM_TEST", vendorId: "0483", productId: "1234", serialNumber: "fixture-serial" }],
        devices: [
          {
            kind: "hid",
            path: "fixture-game",
            vendorId: 0x0483,
            productId: 0x1234,
            serialNumber: "fixture-serial",
            usagePage: 1,
            usage: 4,
          },
          {
            kind: "hid",
            path: "fixture-keyboard",
            vendorId: 0x0483,
            productId: 0x1234,
            usagePage: 1,
            usage: 6,
          },
          { kind: "hid", path: "fixture-mouse", usagePage: 1, usage: 2 },
        ],
        warnings: [],
      },
      "fixture-time",
      (value) => value,
    );
    expect(interfaces[0].groupId).toBe(interfaces[1].groupId);
    expect(interfaces[1].groupId).not.toBe(interfaces[2].groupId);
    expect(
      hardwareCounts({
        ...emptyHardwareSnapshot(),
        sources: { serial: "ready", hid: "ready", usb: "ready" },
        interfaces,
      }),
    ).toEqual({ serial: 1, game: 1, dfu: 0, programmer: 0, other: 2 });
    expect(isGameController(1, 5)).toBe(true);
    expect(isGameController(1, 8)).toBe(true);
    expect(isGameController()).toBe(false);
  });
  it("does not collapse interfaces without a usable serial number or path", () => {
    const interfaces = normalizeInterfaces(
      {
        ports: [],
        devices: [
          { kind: "hid", vendorId: 1, productId: 2 },
          { kind: "hid", vendorId: 1, productId: 2 },
        ],
        warnings: [],
      },
      "now",
      (value) => value,
    );
    expect(interfaces).toHaveLength(2);
    expect(interfaces[0].groupId).not.toBe(interfaces[1].groupId);
  });
  it("coalesces refreshes, records disconnects and distinguishes failed enumeration from absence", async () => {
    let ports: PortInfo[] = [{ path: "COM_TEST" }];
    let fail = false;
    const list = vi.fn(async () => {
      if (fail) throw new Error("injected provider failure");
      return ports;
    });
    const manager = new HardwareDiscovery(
      [
        { id: "hid", discover: async () => [] },
        { id: "usb", discover: async () => [] },
      ],
      list,
    );
    const a = manager.refresh();
    const b = manager.refresh();
    expect(a).toBe(b);
    await a;
    expect(list).toHaveBeenCalledTimes(1);
    const id = manager.snapshot.interfaces[0].id;
    fail = true;
    await manager.refresh();
    expect(manager.snapshot.sources.serial).toBe("error");
    expect(manager.snapshot.interfaces[0].connected).toBe(true);
    expect(hardwareCounts(manager.snapshot).serial).toBe(0);
    fail = false;
    ports = [];
    await manager.refresh();
    expect(manager.snapshot.interfaces.find((item) => item.id === id)?.connected).toBe(false);
    ports = [{ path: "COM_TEST" }];
    await manager.refresh();
    expect(manager.snapshot.interfaces.find((item) => item.id === id)?.connected).toBe(true);
    manager.stop();
  });
  it("runs and stops passive monitoring without overlapping polls", async () => {
    const emit = vi.fn();
    const list = vi.fn(async () => []);
    const manager = new HardwareDiscovery([], list, 10);
    manager.start(emit);
    await new Promise((resolve) => setTimeout(resolve, 35));
    manager.stop();
    const count = list.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 35));
    expect(list).toHaveBeenCalledTimes(count);
    expect(emit).toHaveBeenCalled();
    expect(manager.snapshot.monitoring).toBe(false);
  });
  it("times out a stalled provider without issuing concurrent native requests", async () => {
    let finish: (value: PortInfo[]) => void = () => {};
    const list = vi.fn(
      () =>
        new Promise<PortInfo[]>((resolve) => {
          finish = resolve;
        }),
    );
    const manager = new HardwareDiscovery([], list, 10, 5);
    await manager.refresh();
    await manager.refresh();
    expect(manager.snapshot.sources.serial).toBe("error");
    expect(list).toHaveBeenCalledTimes(1);
    finish([]);
    await Promise.resolve();
    manager.stop();
  });
  it("redacts diagnostic identifiers and provider errors by default", () => {
    const interfaces = normalizeInterfaces(
      {
        ports: [{ path: "COM_TEST", serialNumber: "PRIVATE-SERIAL", pnpId: "PRIVATE-PNP" }],
        devices: [{ kind: "hid", path: "PRIVATE-HID-PATH", serialNumber: "PRIVATE-HID-SERIAL" }],
        warnings: [],
      },
      "now",
      (value) => `PRIVATE-ID:${value}`,
    );
    const snapshot = { ...emptyHardwareSnapshot(), interfaces, warnings: ["PRIVATE-ERROR"] };
    const redacted = hardwareDiagnostics(snapshot);
    expect(redacted).not.toContain("PRIVATE");
    expect(redacted).toContain("COM_TEST");
    expect(hardwareDiagnostics(snapshot, true)).toContain("PRIVATE-SERIAL");
  });
});
describe("Controller read model — simulated API samples, never physical compatibility proof", () => {
  it("keeps generic axes and buttons, exposes no assumed pedal mapping or raw HID integers", () => {
    const actuator = {
      playEffect: vi.fn(() => {
        throw new Error("must never run");
      }),
    };
    const pad = {
      index: 0,
      id: "SIMULATED TEST CONTROLLER",
      connected: true,
      mapping: "",
      timestamp: 42,
      axes: [-1, 0.75, 1.28],
      buttons: [{ value: 0.5, pressed: true, touched: true }],
      vibrationActuator: actuator,
    } as unknown as Gamepad;
    const sample = sampleGamepad(pad);
    expect(sample.axes).toEqual([-1, 0.75, 1.28]);
    expect(sample.dpad).toBeNull();
    expect(sample.buttons[0].value).toBe(0.5);
    expect(actuator.playEffect).not.toHaveBeenCalled();
  });
  it("decodes only the declared standard D-pad, never guesses an unmapped hat angle", () => {
    const buttons = Array.from({ length: 16 }, (_, index) => ({
      value: index === 12 ? 1 : 0,
      pressed: index === 12,
      touched: false,
    }));
    const pad = {
      index: 0,
      id: "SIMULATED",
      connected: true,
      mapping: "standard",
      timestamp: 0,
      axes: [],
      buttons,
    } as unknown as Gamepad;
    expect(sampleGamepad(pad).dpad).toBe("Cima");
    expect(sampleGamepad({ ...pad, mapping: "" } as Gamepad).dpad).toBeNull();
  });
});
