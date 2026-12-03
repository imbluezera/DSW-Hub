import { createHash, randomUUID } from "node:crypto";
import { access, mkdir, readdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, delimiter, isAbsolute, join } from "node:path";
import type { Board, BoardDetails, Core, Library, ToolInfo } from "../../shared/workshop";
import {
  coreIdSchema,
  coreSpecSchema,
  fqbnSchema,
  indexUrlsSchema,
  librarySpecSchema,
} from "../../shared/workshop";
import type { ProcessResult, ProcessRunner } from "./process-runner";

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
export function parseCores(installed: unknown, found: unknown, query: string): Core[] {
  const combined = new Map<string, Core>();
  const installedRows = rows(object(installed).platforms);
  for (const item of [...installedRows, ...rows(object(found).platforms)]) {
    const id = text(item.id);
    if (!coreIdSchema.safeParse(id).success) continue;
    const existing = installedRows.find((row) => row.id === id);
    const releases = object(item.releases);
    const installedVersion = text(existing?.installed_version) || text(existing?.version);
    const versions = [
      ...new Set(
        [...Object.keys(releases), text(item.version), installedVersion].filter(
          (version) => coreSpecSchema.safeParse(`${id}@${version}`).success,
        ),
      ),
    ].sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
    const latest = text(item.latest_version) || text(item.latest) || versions[0] || "";
    const previous = combined.get(id);
    combined.set(id, {
      id,
      name: text(item.name) || text(object(releases[latest]).name) || previous?.name || id,
      installed: installedVersion,
      latest,
      versions: [...new Set([...versions, ...(previous?.versions ?? [])])],
    });
  }
  const needle = query.trim().toLowerCase();
  const foundIds = new Set(rows(object(found).platforms).map((item) => text(item.id)));
  return [...combined.values()]
    .filter(
      (core) => !needle || foundIds.has(core.id) || `${core.id} ${core.name}`.toLowerCase().includes(needle),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}
export function parseBoardDetails(raw: unknown, fqbn: string): BoardDetails {
  const result = object(raw);
  return {
    fqbn,
    name: text(result.name),
    options: rows(result.config_options).map((option) => ({
      id: text(option.option),
      label: text(option.option_label) || text(option.option),
      values: rows(option.values).map((value) => ({
        value: text(value.value),
        label: text(value.value_label) || text(value.value),
        selected: value.selected === true,
      })),
    })),
  };
}
function cliFailure(result: ProcessResult, action: string): Error {
  if (result.cancelled) return new Error(`${action}: operação cancelada.`);
  const raw = result.stderr.trim() || result.stdout.trim();
  let detail = raw;
  if (raw.startsWith("{") || raw.startsWith("[")) {
    try {
      const value = object(JSON.parse(raw));
      detail = text(value.error) || text(object(value.error).message) || text(value.message);
    } catch {
      detail = "Resposta de erro inválida da ferramenta.";
    }
  }
  if (/index|package.*not found/i.test(detail))
    detail += "\nRevise as URLs e use Atualizar índices no Board Manager.";
  if (/network|timeout|connection|download|EOF/i.test(detail))
    detail += "\nVerifique a conexão, proxy/firewall e tente atualizar os índices novamente.";
  return new Error(
    `${action}: ${detail.slice(-4000) || `Arduino CLI encerrou com código ${result.exitCode}.`}`,
  );
}
export class ArduinoToolchain implements ToolchainProvider {
  tool: ToolInfo | null = null;
  readonly configPath: string;
  constructor(
    readonly dataRoot: string,
    readonly runner: ProcessRunner,
    readonly packageDataRoot = join(dataRoot, "data"),
  ) {
    this.configPath = join(dataRoot, "arduino-cli.yaml");
  }
  async initialize() {
    await mkdir(this.dataRoot, { recursive: true });
    const dirs = {
      data: this.packageDataRoot,
      downloads: join(this.dataRoot, "downloads"),
      user: join(this.dataRoot, "sketchbook"),
    };
    const previous = join(this.dataRoot, "data");
    if (previous !== dirs.data) {
      try {
        await access(previous);
        try {
          await access(dirs.data);
          if ((await readdir(previous)).length)
            throw new Error(
              "Existem duas pastas de pacotes Arduino. Preserve os dados e revise a migração antes de continuar.",
            );
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
          await mkdir(join(dirs.data, ".."), { recursive: true });
          await rename(previous, dirs.data);
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    for (const path of Object.values(dirs)) await mkdir(path, { recursive: true });
    const urls = await this.indexUrls();
    await this.writeConfiguration(dirs, urls);
  }
  async indexUrls(): Promise<string[]> {
    try {
      const config = object(JSON.parse(await readFile(this.configPath, "utf8")));
      return indexUrlsSchema.parse(object(config.board_manager).additional_urls ?? []);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw new Error(
        "Configuração de índices inválida. Revise arduino-cli.yaml no ambiente isolado do Hub; o arquivo não foi sobrescrito.",
      );
    }
  }
  private async writeConfiguration(dirs: { data: string; downloads: string; user: string }, urls: string[]) {
    const temporary = `${this.configPath}.${randomUUID()}.tmp`;
    try {
      await writeFile(
        temporary,
        JSON.stringify(
          {
            directories: dirs,
            board_manager: { additional_urls: urls },
            library: { enable_unsafe_install: false },
            network: { connection_timeout: "60s" },
          },
          null,
          2,
        ),
        { encoding: "utf8", flag: "wx" },
      );
      await rename(temporary, this.configPath);
    } finally {
      await rm(temporary, { force: true });
    }
  }
  async setIndexUrls(urls: string[]) {
    const parsed = indexUrlsSchema.parse(urls).map((url) => new URL(url).href);
    await mkdir(this.dataRoot, { recursive: true });
    await this.writeConfiguration(
      {
        data: this.packageDataRoot,
        downloads: join(this.dataRoot, "downloads"),
        user: join(this.dataRoot, "sketchbook"),
      },
      parsed,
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
      channel: "packages",
      quiet: true,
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
    this.runner.log(`Arduino CLI ${version} detectado.\n`, "system", "packages");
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
  async run(args: string[], cwd = this.dataRoot, quiet = false) {
    const tool = await this.requireTool();
    return this.runner.run(tool.path, ["--config-file", this.configPath, "--no-color", ...args], {
      cwd,
      channel: args[0] === "compile" ? "build" : "packages",
      quiet,
      captureLimit: quiet ? 32 * 1024 * 1024 : undefined,
    });
  }
  async json(args: string[]) {
    const action = args.slice(0, 2).join(" ");
    this.runner.log(`Consultando ${action}…\n`, "system", "packages");
    const result = await this.run([...args, "--json"], this.dataRoot, true);
    if (result.exitCode !== 0 || result.cancelled) throw cliFailure(result, action);
    if (result.truncated)
      throw new Error(`${action}: resposta excedeu o limite de 32 Mi caracteres. Refine a pesquisa.`);
    let parsed: JsonObject;
    try {
      parsed = object(JSON.parse(result.stdout));
    } catch {
      throw new Error(
        `${action}: o Arduino CLI retornou JSON inválido. Atualize os índices e tente novamente.`,
      );
    }
    const warnings = Array.isArray(parsed.warnings)
      ? parsed.warnings.filter((warning): warning is string => typeof warning === "string")
      : [];
    if (warnings.some((warning) => /^Error (initializing|loading)/i.test(warning)))
      throw new Error(warnings.join("\n").slice(-12000));
    this.runner.log(`${action}: consulta concluída.\n`, "system", "packages");
    return parsed;
  }
  async updateIndexes() {
    for (const args of [
      ["core", "update-index"],
      ["lib", "update-index"],
    ]) {
      const result = await this.run(args);
      if (result.exitCode !== 0 || result.cancelled) throw cliFailure(result, "Atualizar índices");
    }
  }
  async boards(): Promise<Board[]> {
    const result = await this.json(["board", "listall"]);
    return rows(result.boards)
      .map((board) => ({ name: text(board.name), fqbn: text(board.fqbn) }))
      .filter((board) => board.fqbn);
  }
  async boardDetails(fqbn: string): Promise<BoardDetails> {
    fqbnSchema.parse(fqbn);
    const details = parseBoardDetails(await this.json(["board", "details", "--fqbn", fqbn]), fqbn);
    const requested = fqbn.split(":")[3]?.split(",") ?? [];
    const seen = new Set<string>();
    for (const entry of requested) {
      const [id, value] = entry.split("=");
      if (
        seen.has(id) ||
        !details.options.some(
          (option) => option.id === id && option.values.some((candidate) => candidate.value === value),
        )
      )
        throw new Error(`Opção de placa não reconhecida pelo core instalado: ${entry}`);
      seen.add(id);
    }
    return details;
  }
  async cores(query: string): Promise<Core[]> {
    const installed = await this.json(["core", "list"]);
    const found = await this.json(["core", "search", ...(query.trim() ? [query.trim()] : []), "--all"]);
    return parseCores(installed, found, query);
  }
  async installCore(spec: string) {
    coreSpecSchema.parse(spec);
    const result = await this.run(["core", "install", spec, "--skip-post-install", "--skip-pre-uninstall"]);
    if (result.exitCode !== 0 || result.cancelled) throw cliFailure(result, "Instalar core");
  }
  async removeCore(id: string) {
    coreIdSchema.parse(id);
    const result = await this.run(["core", "uninstall", id, "--skip-post-install", "--skip-pre-uninstall"]);
    if (result.exitCode !== 0 || result.cancelled) throw cliFailure(result, "Remover core");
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
