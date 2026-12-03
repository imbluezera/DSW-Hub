import { link, mkdir, mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MockBinding } from "@serialport/binding-mock";
import { SerialPortStream } from "@serialport/stream";
import type { SerialPort } from "serialport";
import { describe, expect, it } from "vitest";
import { parseDiagnostics, parseMemory } from "../src/main/workshop/build-manager";
import { validatedFlashAdapters } from "../src/main/workshop/flash";
import { ProcessRunner } from "../src/main/workshop/process-runner";
import { PortRegistry, SerialMonitorService } from "../src/main/workshop/serial";
import { isWithin, WorkspaceService } from "../src/main/workshop/workspace";
import {
  coreSpecSchema,
  fqbnSchema,
  relativeFileSchema,
  requestSchemas,
  type WorkshopEvent,
} from "../src/shared/workshop";

describe("Workshop security boundaries", () => {
  it.each([
    "../escape.ino",
    "x/../../escape.ino",
    "C:/outside.ino",
    "file.ino:stream",
    "a\\b.ino",
    "/root.ino",
    "CON.cpp",
    "src/NUL.h",
    "src/.. /x.cpp",
    "bad\0.ino",
  ])("rejects path %s", (path) => {
    expect(relativeFileSchema.safeParse(path).success).toBe(false);
  });
  it("rejects arbitrary process options and unpinned core installs", () => {
    expect(
      requestSchemas.build.safeParse({
        fqbn: "arduino:avr:uno",
        configuration: "release",
        command: "cmd.exe",
      }).success,
    ).toBe(false);
    expect(coreSpecSchema.safeParse("arduino:avr;cmd").success).toBe(false);
    expect(coreSpecSchema.safeParse("arduino:avr").success).toBe(false);
    expect(fqbnSchema.safeParse("--upload").success).toBe(false);
    expect(fqbnSchema.safeParse("arduino:avr:nano:cpu=atmega328old").success).toBe(true);
    expect(validatedFlashAdapters).toHaveLength(0);
    expect(Object.keys(requestSchemas)).not.toContain("upload");
  });
  it("reads and edits within an untrusted project, rejects external edits and blocks builds", async () => {
    const root = await mkdtemp(join(tmpdir(), "dsw-workspace-"));
    const workspace = new WorkspaceService();
    const project = await workspace.createSketch(root, "Blink");
    expect(project.trusted).toBe(false);
    expect(project.system).toBe("arduino");
    await expect(workspace.validateArduino()).rejects.toThrow("Confie");
    const source = await workspace.read("Blink.ino");
    const saved = await workspace.save("Blink.ino", `${source.text}\n// saved`, source.hash);
    expect(await readFile(join(project.root, "Blink.ino"), "utf8")).toBe(saved.text);
    await writeFile(join(project.root, "Blink.ino"), "// external");
    await expect(workspace.save("Blink.ino", "// overwrite", saved.hash)).rejects.toThrow("mudou no disco");
    expect((await workspace.create("src/controller.cpp")).text).toBe("");
    await expect(workspace.create("src/controller.cpp")).rejects.toThrow();
    await expect(workspace.read("../outside.cpp")).rejects.toThrow();
    expect(isWithin(project.root, `${project.root}-other/file.cpp`)).toBe(false);
  });
  it("rejects junction traversal and preserves external build systems", async () => {
    const parent = await mkdtemp(join(tmpdir(), "dsw-junction-"));
    const outside = join(parent, "outside");
    const project = join(parent, "project");
    await mkdir(outside);
    await mkdir(project);
    await writeFile(join(outside, "secret.cpp"), "secret");
    await writeFile(join(project, "CMakeLists.txt"), "cmake_minimum_required(VERSION 3.20)");
    await symlink(outside, join(project, "linked"), process.platform === "win32" ? "junction" : "dir");
    const workspace = new WorkspaceService();
    expect((await workspace.load(project)).system).toBe("cmake");
    await expect(workspace.read("linked/secret.cpp")).rejects.toThrow("Links");
    workspace.requireProject().trusted = true;
    await expect(workspace.validateArduino()).rejects.toThrow("não implementado");
  });
  it("saves atomically without modifying a hard-linked file outside the workspace", async () => {
    const parent = await mkdtemp(join(tmpdir(), "dsw-hardlink-"));
    const root = join(parent, "project");
    await mkdir(root);
    const outside = join(parent, "external.cpp");
    await writeFile(outside, "// original\n");
    await link(outside, join(root, "linked.cpp"));
    const workspace = new WorkspaceService();
    await workspace.load(root);
    const source = await workspace.read("linked.cpp");
    await workspace.save(source.path, "// only project changes\n", source.hash);
    expect(await readFile(outside, "utf8")).toBe("// original\n");
    expect(await readFile(join(root, "linked.cpp"), "utf8")).toBe("// only project changes\n");
  });
});
describe("process management", () => {
  it("captures actual stdout, stderr and failure exit status", async () => {
    const events: WorkshopEvent[] = [];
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
    const events: WorkshopEvent[] = [];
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
    await service.send("manual", "crlf");
    expect(port?.port?.recording.toString()).toBe("manual\r\n");
    expect(service.log()).toContain("[TX] manual");
    await service.disconnect();
    expect(service.path).toBeNull();
    expect(registry.owner("DSW_TEST_PORT")).toBeNull();
    service.clear();
    expect(service.records).toHaveLength(0);
    expect(events.some((event) => event.type === "serial-state" && event.path === null)).toBe(true);
  });
});
describe("compiler parsers", () => {
  it("only displays memory values actually present in compiler output", () => {
    expect(parseMemory("no memory information")).toEqual([]);
    expect(
      parseMemory(
        "Sketch uses 924 bytes (2%) of program storage space. Maximum is 32256 bytes.\nGlobal variables use 9 bytes (0%) of dynamic memory, leaving 2039 bytes for local variables. Maximum is 2048 bytes.",
      ),
    ).toEqual([
      { kind: "flash", used: 924, total: 32256 },
      { kind: "ram", used: 9, total: 2048 },
    ]);
  });
  it("parses actual compiler diagnostic syntax without granting access outside the workspace", () => {
    const root = process.cwd();
    const diagnostics = parseDiagnostics(
      `${join(root, "Blink.ino")}:4:8: error: missing semicolon\n${join(tmpdir(), "other.cpp")}:2:1: warning: external`,
      root,
    );
    expect(diagnostics[0]).toMatchObject({ file: "Blink.ino", line: 4, column: 8, severity: "error" });
    expect(diagnostics[1].file).toBeUndefined();
  });
});
