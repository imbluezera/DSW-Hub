import { randomUUID } from "node:crypto";
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import {
  type BuildDiagnostic,
  type BuildResult,
  fqbnSchema,
  type MemoryUsage,
  type Project,
} from "../../shared/workshop";
import type { ArduinoToolchain } from "./toolchains";
import { isWithin, type WorkspaceService } from "./workspace";

export interface BuildRequest {
  fqbn: string;
  configuration: "release" | "debug";
}
export interface BuildAdapter {
  readonly id: string;
  supports(project: Project): boolean;
  build(request: BuildRequest): Promise<BuildResult>;
}
// Contracts only. No implementation is registered for these systems in Phase 02.
export interface PlatformIOBuildAdapter extends BuildAdapter {
  readonly id: "platformio";
}
export interface CMakeBuildAdapter extends BuildAdapter {
  readonly id: "cmake";
}
export interface MakeBuildAdapter extends BuildAdapter {
  readonly id: "make";
}
export function parseMemory(output: string): MemoryUsage[] {
  const memory: MemoryUsage[] = [];
  const flash = /Sketch uses\s+(\d+)\s+bytes[^\n]*Maximum is\s+(\d+)/i.exec(output);
  const ram = /Global variables use\s+(\d+)\s+bytes[^\n]*Maximum is\s+(\d+)/i.exec(output);
  if (flash) memory.push({ kind: "flash", used: Number(flash[1]), total: Number(flash[2]) });
  if (ram) memory.push({ kind: "ram", used: Number(ram[1]), total: Number(ram[2]) });
  return memory;
}
export function parseDiagnostics(output: string, root: string): BuildDiagnostic[] {
  const diagnostics: BuildDiagnostic[] = [];
  for (const line of output.split(/\r?\n/)) {
    const match = /^(.+?):(\d+):(\d+):\s*(fatal error|error|warning):\s*(.+)$/.exec(line);
    if (!match) continue;
    diagnostics.push({
      file: isWithin(root, match[1]) ? relative(root, match[1]).split(sep).join("/") : undefined,
      line: Number(match[2]),
      column: Number(match[3]),
      severity: match[4] === "warning" ? "warning" : "error",
      message: match[5],
    });
    if (diagnostics.length >= 500) break;
  }
  return diagnostics;
}
export class ArduinoBuildAdapter implements BuildAdapter {
  readonly id = "arduino";
  lastDirectory: string | null = null;
  lastResult: BuildResult | null = null;
  constructor(
    readonly workspace: WorkspaceService,
    readonly toolchain: ArduinoToolchain,
    readonly buildsRoot: string,
  ) {}
  supports(project: Project) {
    return project.system === "arduino";
  }
  async build(request: BuildRequest): Promise<BuildResult> {
    fqbnSchema.parse(request.fqbn);
    const project = await this.workspace.validateArduino();
    const boards = await this.toolchain.boards();
    const baseFqbn = request.fqbn.split(":").slice(0, 3).join(":");
    if (!boards.some((board) => board.fqbn === baseFqbn))
      throw new Error("Esta placa/FQBN não está instalada. Instale o core correspondente no Board Manager.");
    await this.toolchain.boardDetails(request.fqbn);
    const id = randomUUID();
    const directory = join(this.buildsRoot, id);
    await mkdir(directory, { recursive: true });
    const args = [
      "compile",
      "--fqbn",
      request.fqbn,
      "--build-path",
      directory,
      "--warnings",
      "all",
      "--verbose",
    ];
    if (request.configuration === "debug") args.push("--optimize-for-debug");
    args.push(project.root);
    const result = await this.toolchain.run(args, project.root);
    const output = `${result.stdout}\n${result.stderr}`;
    const status = result.cancelled ? "cancelled" : result.exitCode === 0 ? "success" : "failed";
    const artifacts: BuildResult["artifacts"] = [];
    if (status === "success") {
      for (const name of await readdir(directory)) {
        if (/\.(hex|bin|elf|uf2|eep|map)$/i.test(name)) {
          const info = await stat(join(directory, name));
          if (info.isFile()) artifacts.push({ name, size: info.size });
        }
      }
    }
    const built: BuildResult = {
      id,
      status,
      exitCode: result.exitCode,
      durationMs: result.durationMs,
      artifacts,
      memory: parseMemory(output),
      diagnostics: parseDiagnostics(output, project.root),
      fqbn: request.fqbn,
    };
    await writeFile(join(directory, "build.log"), output, "utf8");
    await writeFile(join(directory, "result.json"), JSON.stringify(built, null, 2), "utf8");
    this.lastDirectory = directory;
    this.lastResult = built;
    return built;
  }
}
export class BuildManager {
  private running = false;
  constructor(readonly arduino: ArduinoBuildAdapter) {}
  get busy() {
    return this.running;
  }
  async build(request: BuildRequest) {
    if (this.running || this.arduino.toolchain.runner.busy)
      throw new Error("Aguarde ou cancele a operação atual.");
    this.running = true;
    try {
      return await this.arduino.build(request);
    } finally {
      this.running = false;
    }
  }
}
