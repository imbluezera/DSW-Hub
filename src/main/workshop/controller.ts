import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import {
  indexUrlsSchema,
  type LogChannel,
  type WorkshopEvent,
  type WorkshopState,
} from "../../shared/workshop";
import { ArduinoBuildAdapter, BuildManager, type BuildRequest } from "./build-manager";
import { HardwareDiscovery } from "./hardware";
import { ProcessRunner } from "./process-runner";
import { PortRegistry, SerialMonitorService } from "./serial";
import { ArduinoToolchain } from "./toolchains";
import { WorkspaceService } from "./workspace";

export interface NativeDialogs {
  directory(title: string): Promise<string | null>;
  executable(): Promise<string | null>;
  firmware(): Promise<string | null>;
  save(title: string, name: string): Promise<string | null>;
  confirm(title: string, message: string, detail: string): Promise<boolean>;
}
export class WorkshopController {
  readonly workspace = new WorkspaceService();
  readonly runner: ProcessRunner;
  readonly toolchain: ArduinoToolchain;
  readonly hardware = new HardwareDiscovery();
  readonly serial: SerialMonitorService;
  readonly builds: BuildManager;
  private initialization: Promise<unknown> | null = null;
  private logs: Record<LogChannel, string> = { build: "", packages: "" };
  private operation = false;
  constructor(
    readonly dataRoot: string,
    readonly dialogs: NativeDialogs,
    private emit: (event: WorkshopEvent) => void,
  ) {
    this.runner = new ProcessRunner((event) => {
      if (event.type === "log") {
        const channel = event.channel ?? "build";
        this.logs[channel] = `${this.logs[channel]}${event.time} [${event.stream}] ${event.text}`.slice(
          -2 * 1024 * 1024,
        );
      }
      emit(event);
    });
    // Keep GCC's expanded multilib include paths below Windows' legacy path limit.
    // Configuration stays in arduino/; packages move together, never merge or delete.
    this.toolchain = new ArduinoToolchain(join(dataRoot, "arduino"), this.runner, join(dataRoot, "d"));
    this.builds = new BuildManager(
      new ArduinoBuildAdapter(this.workspace, this.toolchain, join(dataRoot, "builds")),
    );
    this.serial = new SerialMonitorService(new PortRegistry(), emit, () => this.hardware.ports());
  }
  get busy() {
    return this.operation || this.runner.busy || this.builds.busy;
  }
  idle() {
    if (this.busy)
      throw new Error("Aguarde ou cancele a operação atual antes de alterar o workspace/toolchain.");
  }
  async initialize() {
    if (!this.initialization) this.initialization = this.toolchain.detect();
    try {
      await this.initialization;
    } catch (error) {
      this.initialization = null;
      throw error;
    }
  }
  async state(): Promise<WorkshopState> {
    await this.initialize();
    return {
      project: this.workspace.project,
      tool: this.toolchain.tool,
      busy: this.busy,
      serialPath: this.serial.path,
      serialRecords: this.serial.records,
      lastBuild: this.builds.arduino.lastResult,
    };
  }
  async exclusive<T>(task: () => Promise<T>): Promise<T> {
    this.idle();
    this.operation = true;
    try {
      return await task();
    } finally {
      this.operation = false;
    }
  }
  async canDiscard() {
    if (!this.workspace.dirty.size) return true;
    return this.dialogs.confirm(
      "Alterações não salvas",
      "Descartar as alterações não salvas?",
      [...this.workspace.dirty].join("\n"),
    );
  }
  async openProject() {
    return this.exclusive(async () => {
      if (!(await this.canDiscard())) return null;
      const root = await this.dialogs.directory("Abrir pasta de projeto — DSW Workshop");
      return root ? this.workspace.load(root) : null;
    });
  }
  async newSketch(name: string) {
    return this.exclusive(async () => {
      if (!(await this.canDiscard())) return null;
      const parent = await this.dialogs.directory(`Escolha onde criar a pasta ${name}`);
      return parent ? this.workspace.createSketch(parent, name) : null;
    });
  }
  async trust(trusted: boolean) {
    this.idle();
    const project = this.workspace.requireProject();
    if (!trusted) {
      project.trusted = false;
      return project;
    }
    if (
      await this.dialogs.confirm(
        "Workspace Trust",
        "Confiar neste projeto para executar builds?",
        `${project.root}\n\nCompiladores, receitas de cores e arquivos de projeto podem executar código com suas permissões. Abra e revise arquivos antes de confiar. A confiança vale apenas nesta sessão e não constitui sandbox.`,
      )
    )
      project.trusted = true;
    return project;
  }
  async selectTool() {
    return this.exclusive(async () => {
      const path = await this.dialogs.executable();
      if (!path) return null;
      if (
        !(await this.dialogs.confirm(
          "Executável externo",
          "Usar este Arduino CLI?",
          `${path}\n\nEle será executado com suas permissões. Selecione somente uma instalação obtida da fonte oficial.`,
        ))
      )
        return null;
      return this.toolchain.use(path);
    });
  }
  async installCore(spec: string) {
    return this.exclusive(async () => {
      if (
        !(await this.dialogs.confirm(
          "Instalar core",
          `Instalar ${spec}?`,
          `Serão baixados core e compiladores pelo índice oficial para ${this.toolchain.dataRoot}. Scripts de pós-instalação/pré-remoção serão ignorados. Nenhum driver será alterado e nenhuma placa será gravada.`,
        ))
      )
        return false;
      try {
        await this.toolchain.installCore(spec);
      } finally {
        this.emit({ type: "boards-changed" });
      }
      return true;
    });
  }
  async setIndexUrls(urls: string[]) {
    const parsed = indexUrlsSchema.parse(urls);
    return this.exclusive(async () => {
      if (
        !(await this.dialogs.confirm(
          "Fontes de placas",
          "Salvar URLs adicionais de placas?",
          `Os índices podem indicar downloads de compiladores e código executável. Confie apenas em fontes conhecidas.\n\n${parsed.join("\n") || "Nenhuma URL adicional."}\n\nSalvar não instala pacotes. Atualize os índices para consultar as fontes.`,
        ))
      )
        return false;
      await this.toolchain.setIndexUrls(parsed);
      return true;
    });
  }
  async removeCore(id: string) {
    return this.exclusive(async () => {
      if (
        !(await this.dialogs.confirm(
          "Remover core",
          `Remover ${id}?`,
          `O pacote e ferramentas que não forem mais usadas serão removidos somente do ambiente isolado ${this.toolchain.dataRoot}. Projetos e instalações externas serão preservados.`,
        ))
      )
        return false;
      try {
        await this.toolchain.removeCore(id);
      } finally {
        this.emit({ type: "boards-changed" });
      }
      return true;
    });
  }
  async installLibrary(spec: string) {
    return this.exclusive(async () => {
      if (
        !(await this.dialogs.confirm(
          "Instalar biblioteca",
          `Instalar ${spec}?`,
          "A biblioteca e suas dependências serão baixadas pelo Arduino CLI para o sketchbook isolado do Hub. Consulte a licença de cada biblioteca antes de redistribuir firmware.",
        ))
      )
        return false;
      await this.toolchain.installLibrary(spec);
      return true;
    });
  }
  async build(request: BuildRequest) {
    return this.exclusive(() => this.builds.build(request));
  }
  async exportArtifacts() {
    const adapter = this.builds.arduino;
    if (
      !adapter.lastDirectory ||
      adapter.lastResult?.status !== "success" ||
      !adapter.lastResult.artifacts.length
    )
      throw new Error("Não há artefatos de um build concluído com sucesso.");
    const parent = await this.dialogs.directory("Exportar artefatos de compilação");
    if (!parent) return null;
    const directory = join(parent, `dsw-build-${adapter.lastResult.id}`);
    await mkdir(directory);
    for (const artifact of adapter.lastResult.artifacts)
      await copyFile(join(adapter.lastDirectory, artifact.name), join(directory, artifact.name));
    await copyFile(join(adapter.lastDirectory, "build.log"), join(directory, "build.log"));
    await copyFile(join(adapter.lastDirectory, "result.json"), join(directory, "result.json"));
    return directory;
  }
  async exportLog(serial: boolean, channel: LogChannel = "build") {
    const file = await this.dialogs.save(
      serial
        ? "Exportar log serial"
        : channel === "packages"
          ? "Exportar log de pacotes"
          : "Exportar log de compilação",
      serial ? "dsw-serial.log" : channel === "packages" ? "dsw-packages.log" : "dsw-build.log",
    );
    if (!file) return null;
    const content = serial ? this.serial.log() : this.logs[channel];
    await writeFile(file, content, "utf8");
    return file;
  }
  async selectFirmware() {
    const path = await this.dialogs.firmware();
    if (!path) return null;
    const canonical = await realpath(path);
    const info = await stat(canonical);
    if (
      !info.isFile() ||
      ![".bin", ".hex", ".elf", ".uf2"].includes(extname(canonical).toLowerCase()) ||
      info.size > 64 * 1024 * 1024
    )
      throw new Error("Selecione firmware BIN, HEX, ELF ou UF2 de até 64 MiB.");
    return {
      path: canonical,
      name: basename(canonical),
      size: info.size,
      sha256: createHash("sha256")
        .update(await readFile(canonical))
        .digest("hex"),
    };
  }
  async serialConnect(path: string, baudRate: number) {
    if (
      !(await this.dialogs.confirm(
        "Abrir porta serial",
        `Conectar a ${path} em ${baudRate} baud?`,
        "Abrir portas seriais pode reiniciar determinadas placas devido aos sinais DTR/RTS. Confirme a identidade do dispositivo. O Hub não envia texto automaticamente.",
      ))
    )
      return false;
    await this.serial.connect(path, baudRate);
    return true;
  }
  async shutdown() {
    await this.runner.cancel();
    await this.serial.disconnect();
  }
}
