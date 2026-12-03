import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ArduinoBuildAdapter } from "../src/main/workshop/build-manager";
import { ProcessRunner } from "../src/main/workshop/process-runner";
import { ArduinoToolchain } from "../src/main/workshop/toolchains";
import { WorkspaceService } from "../src/main/workshop/workspace";
import { configuredFqbn, type WorkshopEvent } from "../src/shared/workshop";

const cli = process.env.DSW_TEST_CLI;
const data = process.env.DSW_TEST_STM32_DATA;
describe.skipIf(!cli || !data)("STM32 real toolchain — no upload or device access", () => {
  it("resolves BlackPill F401CC from installed metadata and compiles Blink with real artifacts and memory", async () => {
    const events: WorkshopEvent[] = [];
    const toolchain = new ArduinoToolchain(
      resolve(data as string),
      new ProcessRunner((event) => events.push(event)),
    );
    await toolchain.use(resolve(cli as string), false);
    const urls = await toolchain.indexUrls();
    expect(urls.some((url) => url.includes("package_stmicroelectronics_index.json"))).toBe(true);
    const cores = await toolchain.cores("STM32");
    const core = cores.find((item) => item.id === "STMicroelectronics:stm32");
    expect(core?.installed).toBeTruthy();
    expect(core?.versions).toContain(core?.installed);
    const board = (await toolchain.boards()).find((item) => item.name === "Generic STM32F4 series");
    expect(board).toBeDefined();
    const details = await toolchain.boardDetails(board?.fqbn as string);
    const part = details.options.find((option) =>
      option.values.some((value) => value.label === "BlackPill F401CC"),
    );
    const value = part?.values.find((item) => item.label === "BlackPill F401CC");
    expect(value).toBeDefined();
    const fqbn = configuredFqbn(details, { [part?.id as string]: value?.value as string });
    const selected = await toolchain.boardDetails(fqbn);
    expect(
      selected.options.find((option) => option.id === part?.id)?.values.find((item) => item.selected)?.label,
    ).toBe("BlackPill F401CC");
    expect(selected.options.some((option) => /USB support/i.test(option.label))).toBe(true);
    expect(selected.options.some((option) => /Upload method/i.test(option.label))).toBe(true);
    const workspace = new WorkspaceService();
    await workspace.load(resolve("fixtures/Blink"));
    workspace.requireProject().trusted = true;
    const adapter = new ArduinoBuildAdapter(
      workspace,
      toolchain,
      resolve(".workshop-validation/stm32/builds"),
    );
    const result = await adapter.build({ fqbn, configuration: "release" });
    expect(result.status).toBe("success");
    expect(result.exitCode).toBe(0);
    for (const extension of [".bin", ".elf", ".hex"]) {
      const artifact = result.artifacts.find((item) => item.name.endsWith(extension));
      expect(artifact?.size).toBeGreaterThan(0);
      const bytes = await readFile(join(adapter.lastDirectory as string, artifact?.name as string));
      if (extension === ".elf") expect(bytes.subarray(0, 4)).toEqual(Buffer.from([0x7f, 0x45, 0x4c, 0x46]));
      if (extension === ".elf") expect(bytes.readUInt16LE(18)).toBe(40);
      if (extension === ".hex") expect(bytes.toString("utf8").startsWith(":")).toBe(true);
      if (extension === ".bin") {
        expect(bytes.readUInt32LE(0)).toBeGreaterThanOrEqual(0x20000000);
        expect(bytes.readUInt32LE(0)).toBeLessThanOrEqual(0x20010000);
        expect(bytes.readUInt32LE(4)).toBeGreaterThanOrEqual(0x08000000);
        expect(bytes.readUInt32LE(4)).toBeLessThan(0x08040000);
      }
    }
    expect(result.memory.find((item) => item.kind === "flash")?.used).toBeGreaterThan(0);
    expect(result.memory.find((item) => item.kind === "ram")?.used).toBeGreaterThan(0);
    const packageText = events
      .filter((event) => event.type === "log" && event.channel === "packages")
      .map((event) => (event.type === "log" ? event.text : ""))
      .join("");
    expect(packageText).not.toContain('"config_options"');
    expect(packageText).not.toContain('"platforms"');
    const compilerRoot = join(
      resolve(data as string),
      "data/packages/STMicroelectronics/tools/xpack-arm-none-eabi-gcc",
    );
    const compilerVersion = (await readdir(compilerRoot)).sort((a, b) =>
      b.localeCompare(a, "en", { numeric: true }),
    )[0];
    const size = await new ProcessRunner(() => {}).run(
      join(
        compilerRoot,
        compilerVersion,
        `bin/arm-none-eabi-size${process.platform === "win32" ? ".exe" : ""}`,
      ),
      ["-A", join(adapter.lastDirectory as string, "Blink.ino.elf")],
      { cwd: workspace.requireProject().root },
    );
    expect(size.exitCode).toBe(0);
    const sections = Object.fromEntries(
      [...size.stdout.matchAll(/^(\.[\w.]+)\s+(\d+)\s+\d+/gm)].map((match) => [match[1], Number(match[2])]),
    );
    expect(sections[".data"] + sections[".bss"]).toBe(
      result.memory.find((item) => item.kind === "ram")?.used,
    );
    const verification = {
      elfMachine: "ARM",
      sections,
      imageFlashBytes: result.artifacts.find((item) => item.name.endsWith(".bin"))?.size,
      staticSramBytes: sections[".data"] + sections[".bss"],
      reservedHeapStackBytes: sections["._user_heap_stack"],
    };
    await writeFile(
      resolve(".workshop-validation/stm32/result.json"),
      JSON.stringify({ cli: toolchain.tool?.version, core, fqbn, urls, result, verification }, null, 2),
    );
    console.log(JSON.stringify({ cli: toolchain.tool?.version, core: core?.installed, fqbn, result }));
  }, 300000);
});
