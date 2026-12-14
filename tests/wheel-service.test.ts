import { describe, expect, it } from "vitest";
import type { SerialMonitorService } from "../src/main/hardware/serial";
import { WheelStandard } from "../src/main/hardware/wheel";
import { emptyHardwareSnapshot } from "../src/shared/hardware";
import { wheelFields } from "../src/shared/wheel";

// Simulated CDC firmware; no USB access. Exercise the real adapter and command queue.
function fixture(identity = "DSW ESP32-S3 N16R8 / hid-pid 0.4.0-exp2") {
  const sent: string[] = [];
  const values: Record<string, number> = Object.fromEntries(wheelFields.map(([key, , min]) => [key, min]));
  let mode = "numeric-only-disabled";
  let rejectKey = "";
  const serial = {
    path: null as string | null,
    onData: null as ((s: string) => void) | null,
    async connect() {
      this.path = "TEST_CDC";
    },
    async disconnect() {
      this.path = null;
    },
    async send(command: string) {
      sent.push(command);
      let response = "OK";
      if (command === "sys.hwtype?") response = identity;
      else if (command === "sys.swver?") response = "1.17.1";
      else if (command === "ffbdiag.mode?") response = mode;
      else if (command.startsWith("ffbdiag.")) response = "test diagnostic";
      else if (command.includes("=")) {
        const match = /^(.*?)=(-?\d+)(\?\d+)?$/.exec(command);
        if (!match) throw new Error("Unexpected write");
        const key = match[1] + (match[3] ?? "");
        if (key === rejectKey) response = "ERR";
        else values[key] = Number(match[2]);
      } else if (command !== "axis.zeroenc?") {
        const key = command.endsWith("?") ? command.slice(0, -1) : command;
        response = String(values[key]);
      }
      queueMicrotask(() => this.onData?.(`[${command}|${response}]\n`));
    },
  };
  const snapshot = emptyHardwareSnapshot();
  snapshot.sources.serial = "ready";
  snapshot.interfaces = [
    {
      id: "cdc",
      groupId: "test",
      grouping: "unresolved",
      category: "serial",
      transport: "serial",
      path: "TEST_CDC",
      vendorId: 0x303a,
      productId: 0x4005,
      connected: true,
      lastSeen: "test",
    },
  ];
  const wheel = new WheelStandard(serial as unknown as SerialMonitorService, () => snapshot);
  return {
    wheel,
    sent,
    serial,
    values,
    snapshot,
    setMode: (v: string) => {
      mode = v;
    },
    reject: (v: string) => {
      rejectKey = v;
    },
  };
}
describe("Wheel Standard adapter — simulated CDC firmware", () => {
  it("identifies, reads once, applies with readback and throttles polling", async () => {
    const f = fixture();
    await f.wheel.connect("cdc");
    expect(f.wheel.state.identified).toBe(true);
    expect(Object.keys(f.wheel.state.values)).toHaveLength(wheelFields.length);
    const count = f.sent.length;
    await f.wheel.poll(false);
    await f.wheel.poll(false);
    expect(f.sent).toHaveLength(count);
    await f.wheel.apply({ "axis.degrees": 900, "dswinput.map?0": 6 });
    expect(f.sent.slice(count, count + 5)).toEqual([
      "ffbdiag.mode?",
      "axis.degrees=900",
      "axis.degrees?",
      "dswinput.map=6?0",
      "dswinput.map?0",
    ]);
    expect(f.wheel.state.values["axis.degrees"]).toBe(900);
    expect(f.sent.some((c) => /save|autocal|enable/.test(c))).toBe(false);
    await f.wheel.disconnect();
    expect(f.serial.path).toBeNull();
  });
  it("rejects incompatible identity and absent enumerated ports", async () => {
    const f = fixture("Other firmware 0.4.0-exp2");
    await expect(f.wheel.connect("arbitrary-path")).rejects.toThrow("enumerada");
    expect(f.sent).toHaveLength(0);
    await expect(f.wheel.connect("cdc")).rejects.toThrow("não compatível");
    expect(f.serial.path).toBeNull();
    expect(f.wheel.state.identified).toBe(false);
  });
  it("blocks writes while logical actuation is active and stops at the first ERR", async () => {
    const f = fixture();
    await f.wheel.connect("cdc");
    f.setMode("numeric-only-enabled");
    await expect(f.wheel.apply({ "axis.degrees": 900 })).rejects.toThrow("bloqueada");
    expect(f.sent.some((c) => c.includes("="))).toBe(false);
    f.setMode("numeric-only-disabled");
    f.reject("axis.invert");
    await expect(f.wheel.apply({ "axis.invert": 1, "axis.degrees": 1000 })).rejects.toThrow("recusou");
    expect(f.sent).not.toContain("axis.degrees=1000");
    await f.wheel.disconnect();
  });
  it("disconnect waits for pending identification and releases serial ownership", async () => {
    const f = fixture();
    const connecting = f.wheel.connect("cdc");
    const disconnecting = f.wheel.disconnect();
    await Promise.all([connecting, disconnecting]);
    expect(f.serial.path).toBeNull();
    expect(f.wheel.state.connected).toBe(false);
  });
  it("provider failure keeps connection unknown; confirmed serial removal closes session", async () => {
    const f = fixture();
    await f.wheel.connect("cdc");
    f.snapshot.sources.serial = "error";
    await f.wheel.reconcile();
    expect(f.wheel.state.connected).toBe(true);
    f.serial.path = null;
    await f.wheel.reconcile();
    expect(f.wheel.state.connected).toBe(false);
  });
});
