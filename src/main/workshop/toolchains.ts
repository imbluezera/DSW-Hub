import { createHash } from "node:crypto";
import { access, mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { basename, delimiter, isAbsolute, join } from "node:path";
import type { Board, Core, Library, ToolInfo } from "../../shared/workshop";
import { coreSpecSchema, librarySpecSchema } from "../../shared/workshop";
import type { ProcessRunner } from "./process-runner";

export interface ToolchainProvider {
  detect(): Promise<ToolInfo | null>;
  diagnose(): Promise<{ available: boolean; problems: string[] }>;
}
export interface ManagedToolchainInstaller {
  install(version: string, expectedSha256: string): Promise<ToolInfo>;
  removeManaged(version: string): Promise<void>;
}
type JsonObject = Record<string, unknown>;
function object(value: unknown): JsonObject {
  return value && typeof value === "object" ? (value as JsonObject) : {};
}
function rows(value: unknown): JsonObject[] {
  return Array.isArray(value) ? value.map(object) : [];
}
function text(value: unknown) {
  return typeof value === "string" ? value : "";
}
export class ArduinoToolchain implements ToolchainProvider {
  tool: ToolInfo | null = null;
  readonly configPath: string;
  constructor(
    readonly dataRoot: string,
    readonly runner: ProcessRunner,
  ) {
    this.configPath = join(dataRoot, "arduino-cli.yaml");
  }
  async initialize() {
    await mkdir(this.dataRoot, { recursive: true });
    const dirs = {
      data: join(this.dataRoot, "data"),
      downloads: join(this.dataRoot, "downloads"),
      user: join(this.dataRoot, "sketchbook"),
    };
    for (const path of Object.values(dirs)) await mkdir(path, { recursive: true });
    await writeFile(
      this.configPath,
      JSON.stringify(
        {
          directories: dirs,
          board_manager: { additional_urls: [] },
          library: { enable_unsafe_install: false },
          network: { connection_timeout: "60s" },
        },
        null,
        2,
      ),
      "utf8",
    );
  }
  async detect() {
    await this.initialize();
    const candidates: string[] = [];
    try {
      const settings = JSON.parse(await readFile(join(this.dataRoot, "tool.json"), "utf8"));
      if (typeof settings.path === "string") candidates.push(settings.path);
    } catch {
      /* First run or invalid local settings. */
    }
    const executable = process.platform === "win32" ? "arduino-cli.exe" : "arduino-cli";
    // Do not search the current project directory or resolve shell aliases/scripts.
    for (const path of (process.env.PATH ?? "").split(delimiter).map((path) => path.replace(/^"|"$/g, "")))
      if (isAbsolute(path)) candidates.push(join(path, executable));
    if (process.platform === "win32")
      candidates.push(join(process.env.ProgramFiles ?? "C:\\Program Files", "Arduino CLI", executable));
    for (const candidate of [...new Set(candidates)]) {
      try {
        await access(candidate);
        return await this.use(candidate, false);
      } catch {
        /* Continue to the next actual executable. */
      }
    }
    this.tool = null;
    return null;
  }
  async use(path: string, persist = true) {
    const canonical = await realpath(path);
    if (
      !new RegExp(`^arduino-cli${process.platform === "win32" ? "\\.exe" : ""}$`, "i").test(
        basename(canonical),
      ) ||
      !(await stat(canonical)).isFile()
    )
      throw new Error("Selecione o executável oficial arduino-cli.");
    await this.initialize();
    const result = await this.runner.run(canonical, ["version", "--json"], {
      cwd: this.dataRoot,
      timeoutMs: 15000,
    });
    if (result.exitCode !== 0)
      throw new Error(result.stderr || "Falha ao consultar a versão do Arduino CLI.");
    const version = text(object(JSON.parse(result.stdout)).VersionString);
    if (!/^\d+\.\d+\.\d+/.test(version)) throw new Error("Resposta de versão inválida do Arduino CLI.");
    this.tool = {
      id: "arduino-cli",
      path: canonical,
      version,
      sha256: createHash("sha256")
        .update(await readFile(canonical))
        .digest("hex"),
      managed: false,
    };
    if (persist)
      await writeFile(join(this.dataRoot, "tool.json"), JSON.stringify({ path: canonical }), "utf8");
    return this.tool;
  }
  async requireTool() {
    if (!this.tool && !(await this.detect()))
      throw new Error(
        "Arduino CLI não encontrado. Instale pela fonte oficial ou selecione o executável no Board Manager.",
      );
    const tool = this.tool as ToolInfo;
    if (
      createHash("sha256")
        .update(await readFile(tool.path))
        .digest("hex") !== tool.sha256
    )
      throw new Error(
        "O executável mudou desde a detecção. Detecte/configure a ferramenta novamente antes de executar.",
      );
    return tool;
  }
  async run(args: string[], cwd = this.dataRoot) {
    const tool = await this.requireTool();
    return this.runner.run(tool.path, ["--config-file", this.configPath, "--no-color", ...args], { cwd });
  }
  async json(args: string[]) {
    const result = await this.run([...args, "--json"]);
    if (result.exitCode !== 0 || result.cancelled)
      throw new Error(
        result.cancelled
          ? "Operação cancelada."
          : (result.stderr || result.stdout || "Arduino CLI retornou um erro.").slice(-12000),
      );
    let parsed: JsonObject;
    try {
      parsed = object(JSON.parse(result.stdout));
    } catch {
      throw new Error("O Arduino CLI retornou JSON inválido. Consulte o console.");
    }
    const warnings = Array.isArray(parsed.warnings)
      ? parsed.warnings.filter((warning): warning is string => typeof warning === "string")
      : [];
    if (warnings.some((warning) => /^Error (initializing|loading)/i.test(warning)))
      throw new Error(warnings.join("\n").slice(-12000));
    return parsed;
  }
  async updateIndexes() {
    for (const args of [
      ["core", "update-index"],
      ["lib", "update-index"],
    ]) {
      const result = await this.run(args);
      if (result.exitCode !== 0 || result.cancelled)
        throw new Error(
          result.cancelled
            ? "Atualização cancelada."
            : result.stderr || "Falha ao atualizar índices oficiais.",
        );
    }
  }
  async boards(): Promise<Board[]> {
    const result = await this.json(["board", "listall"]);
    return rows(result.boards)
      .map((board) => ({ name: text(board.name), fqbn: text(board.fqbn) }))
      .filter((board) => board.fqbn);
  }
  async cores(query: string): Promise<Core[]> {
    const installed = await this.json(["core", "list"]);
    const found = query.trim() ? await this.json(["core", "search", query]) : {};
    const installedRows = rows(installed.platforms);
    const foundRows = rows(found.platforms);
    const combined = new Map<string, Core>();
    for (const item of [...installedRows, ...foundRows]) {
      const id = text(item.id);
      if (!id) continue;
      const existing = installedRows.find((row) => row.id === id);
      const releases = object(item.releases);
      const latest =
        text(item.latest_version) ||
        text(item.latest) ||
        text(item.version) ||
        Object.keys(releases).at(-1) ||
        "";
      combined.set(id, {
        id,
        name: text(item.name) || text(object(releases[latest]).name) || id,
        installed: text(existing?.installed_version) || text(existing?.version),
        latest,
      });
    }
    return [...combined.values()];
  }
  async installCore(spec: string) {
    coreSpecSchema.parse(spec);
    const result = await this.run([
      "core",
      "install",
      spec,
      "--skip-post-install",
      "--skip-pre-uninstall",
      "--no-overwrite",
    ]);
    if (result.exitCode !== 0 || result.cancelled)
      throw new Error(
        result.cancelled ? "Instalação cancelada." : result.stderr || "Falha ao instalar core.",
      );
  }
  async libraries(query: string): Promise<Library[]> {
    const installed = await this.json(["lib", "list"]);
    const installedLibraries = rows(installed.installed_libraries).map((row) => object(row.library));
    if (!query.trim())
      return installedLibraries.map((row) => ({
        name: text(row.name),
        installed: text(row.version),
        latest: "",
      }));
    const found = await this.json(["lib", "search", query]);
    return rows(found.libraries)
      .slice(0, 100)
      .map((row) => ({
        name: text(row.name),
        installed: text(installedLibraries.find((lib) => lib.name === row.name)?.version),
        latest: text(object(row.latest).version) || text(row.version),
      }));
  }
  async installLibrary(spec: string) {
    librarySpecSchema.parse(spec);
    const result = await this.run(["lib", "install", spec]);
    if (result.exitCode !== 0 || result.cancelled)
      throw new Error(
        result.cancelled ? "Instalação cancelada." : result.stderr || "Falha ao instalar biblioteca.",
      );
  }
  async diagnose() {
    return { available: !!this.tool, problems: this.tool ? [] : ["Arduino CLI não configurado."] };
  }
}
