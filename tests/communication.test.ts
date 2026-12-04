import { MockBinding } from "@serialport/binding-mock";
import { SerialPortStream } from "@serialport/stream";
import type { SerialPort } from "serialport";
import { describe, expect, it } from "vitest";
import { PortRegistry, SerialMonitorService } from "../src/main/hardware/serial";
import { ProcessRunner } from "../src/main/services/process-runner";
import type { HubEvent } from "../src/shared/api";

describe("process management", () => {
  it("captures actual stdout, stderr and failure exit status", async () => {
    const events: HubEvent[] = [];
    const runner = new ProcessRunner((event) => events.push(event));
    const result = await runner.run(
      process.execPath,
      ["-e", "process.stdout.write('output'); process.stderr.write('error'); process.exitCode=7"],
      { cwd: process.cwd() },
    );
    expect(result.exitCode).toBe(7);
    expect(result.stdout).toBe("output");
    expect(result.stderr).toBe("error");
    expect(events.some((event) => event.type === "log" && event.stream === "stderr")).toBe(true);
  });
  it("cancels a real child process and releases the manager", async () => {
    const runner = new ProcessRunner(() => {});
    const operation = runner.run(
      process.execPath,
      ["-e", "setInterval(()=>process.stdout.write('running'),50)"],
      { cwd: process.cwd() },
    );
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(runner.busy).toBe(true);
    expect(await runner.cancel()).toBe(true);
    expect((await operation).cancelled).toBe(true);
    expect(runner.busy).toBe(false);
    expect(await runner.cancel()).toBe(false);
  });
});
describe("serial service — explicitly mocked binding, no physical port opened", () => {
  it("receives UTF-8, sends manual CRLF, enforces ownership and disconnects", async () => {
    MockBinding.reset();
    MockBinding.createPort("DSW_TEST_PORT", { echo: false, record: true });
    const events: HubEvent[] = [];
    const registry = new PortRegistry();
    let port: SerialPortStream<typeof MockBinding> | undefined;
    const service = new SerialMonitorService(
      registry,
      (event) => events.push(event),
      () => MockBinding.list(),
      (path, baudRate) => {
        port = new SerialPortStream({ binding: MockBinding, path, baudRate, autoOpen: false });
        return port as unknown as SerialPort;
      },
    );
    await expect(service.send("blocked", "lf")).rejects.toThrow("Conecte");
    await service.connect("DSW_TEST_PORT", 115200);
    expect(registry.owner("DSW_TEST_PORT")).toBe("serial-monitor");
    const other = new SerialMonitorService(
      registry,
      () => {},
      () => MockBinding.list(),
    );
    await expect(other.connect("DSW_TEST_PORT", 115200)).rejects.toThrow("Porta em uso");
    expect(registry.owner("DSW_TEST_PORT")).toBe("serial-monitor");
    expect(() => registry.acquire("DSW_TEST_PORT", "flash")).toThrow("em uso");
    const encoded = Buffer.from("recepção\n");
    port?.port?.emitData(encoded.subarray(0, 6));
    port?.port?.emitData(encoded.subarray(6));
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(
      service.records
        .filter((row) => row.direction === "rx")
        .map((row) => row.text)
        .join(""),
    ).toBe("recepção\n");
    expect(port?.port?.recording.length).toBe(0);
    await service.send("manual", "crlf");
    expect(port?.port?.recording.toString()).toBe("manual\r\n");
    expect(service.log()).toContain("[TX] manual");
    await service.reconcile([]);
    expect(service.path).toBeNull();
    expect(registry.owner("DSW_TEST_PORT")).toBeNull();
    service.clear();
    expect(service.records).toHaveLength(0);
    expect(events.some((event) => event.type === "serial-state" && event.path === null)).toBe(true);
  });
});
