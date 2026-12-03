import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ArduinoBuildAdapter, BuildManager } from "../src/main/workshop/build-manager";
import { ProcessRunner } from "../src/main/workshop/process-runner";
import { ArduinoToolchain } from "../src/main/workshop/toolchains";
import { WorkspaceService } from "../src/main/workshop/workspace";

// Opt-in integration: requires an explicitly prepared, isolated Arduino AVR installation.
const cli = process.env.DSW_TEST_CLI;
const data = process.env.DSW_TEST_ARDUINO_DATA;
describe.skipIf(!cli || !data)("real Arduino CLI — no connected board required", () => {
  it("compiles Blink, exposes real artifacts, reports real errors and cancels compilation", async () => {
    const runner = new ProcessRunner(() => {});
    const toolchain = new ArduinoToolchain(resolve(data as string), runner);
    await toolchain.use(resolve(cli as string), false);
    expect((await toolchain.boards()).some((board) => board.fqbn === "arduino:avr:uno")).toBe(true);
    const workspace = new WorkspaceService();
    await workspace.load(resolve("fixtures/Blink"));
    workspace.requireProject().trusted = true;
    const adapter = new ArduinoBuildAdapter(workspace, toolchain, resolve(".workshop-validation/builds"));
    const builds = new BuildManager(adapter);
    const result = await builds.build({ fqbn: "arduino:avr:uno", configuration: "release" });
    expect(result.status).toBe("success");
    expect(result.exitCode).toBe(0);
    expect(result.artifacts.some((artifact) => artifact.name.endsWith(".hex") && artifact.size > 0)).toBe(
      true,
    );
    expect(result.memory.some((item) => item.kind === "flash" && item.used > 0)).toBe(true);
    expect(await readFile(join(adapter.lastDirectory as string, "build.log"), "utf8")).toContain(
      "Sketch uses",
    );
    const parent = await mkdtemp(join(tmpdir(), "dsw-invalid-"));
    const broken = join(parent, "Broken");
    await mkdir(broken);
    await writeFile(
      join(broken, "Broken.ino"),
      "void setup() { this is a real compiler error; }\nvoid loop() {}\n",
    );
    await workspace.load(broken);
    workspace.requireProject().trusted = true;
    const failed = await builds.build({ fqbn: "arduino:avr:uno", configuration: "release" });
    expect(failed.status).toBe("failed");
    expect(failed.diagnostics.some((item) => item.severity === "error")).toBe(true);
    expect(failed.artifacts).toEqual([]);
    let cancelling = false;
    const cancelRunner = new ProcessRunner((event) => {
      if (
        !cancelling &&
        event.type === "log" &&
        event.text.startsWith("$") &&
        event.text.includes('"compile"')
      ) {
        cancelling = true;
        setTimeout(() => {
          void cancelRunner.cancel();
        }, 20);
      }
    });
    const cancelToolchain = new ArduinoToolchain(resolve(data as string), cancelRunner);
    await cancelToolchain.use(resolve(cli as string), false);
    await workspace.load(resolve("fixtures/Blink"));
    workspace.requireProject().trusted = true;
    const cancelled = await new BuildManager(
      new ArduinoBuildAdapter(workspace, cancelToolchain, resolve(".workshop-validation/builds")),
    ).build({ fqbn: "arduino:avr:uno", configuration: "release" });
    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.artifacts).toEqual([]);
    await writeFile(
      resolve(".workshop-validation/validation-results.json"),
      JSON.stringify({ version: toolchain.tool?.version, success: result, failed, cancelled }, null, 2),
    );
  }, 120000);
});
