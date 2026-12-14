import { StringDecoder } from "node:string_decoder";
import { SerialPort } from "serialport";
import type { HubEvent, PortInfo, SerialRecord } from "../../shared/api";

export class PortRegistry {
  private owners = new Map<string, string>();
  private key(path: string) {
    return process.platform === "win32" ? path.replace(/^\\\\\.\\/, "").toUpperCase() : path;
  }
  acquire(path: string, owner: string) {
    const key = this.key(path);
    const current = this.owners.get(key);
    if (current) throw new Error(`Porta em uso por ${current}. Desconecte antes de continuar.`);
    this.owners.set(key, owner);
  }
  release(path: string, owner: string) {
    if (this.owners.get(this.key(path)) === owner) this.owners.delete(this.key(path));
  }
  owner(path: string) {
    return this.owners.get(this.key(path)) ?? null;
  }
}
export class SerialMonitorService {
  private port: SerialPort | null = null;
  private opening = false;
  private openTask: Promise<void> | null = null;
  private sessionOwner = "serial-monitor";
  onData: ((text: string) => void) | null = null;
  records: SerialRecord[] = [];
  constructor(
    readonly registry: PortRegistry,
    readonly emit: (event: HubEvent) => void,
    readonly list: () => Promise<PortInfo[]>,
    readonly create: (path: string, baudRate: number) => SerialPort = (path, baudRate) =>
      new SerialPort({ path, baudRate, autoOpen: false, lock: true }),
  ) {}
  get path() {
    return this.port?.isOpen ? this.port.path : null;
  }
  get active() {
    return this.opening || !!this.port;
  }
  private record(text: string, direction: SerialRecord["direction"]) {
    const record: SerialRecord = { text: text.slice(-65536), direction, time: new Date().toISOString() };
    this.records.push(record);
    while (
      this.records.length > 2000 ||
      this.records.reduce((sum, row) => sum + row.text.length, 0) > 512 * 1024
    )
      this.records.shift();
    this.emit({ type: "serial", record });
  }
  connect(path: string, baudRate: number, owner = "serial-monitor") {
    if (this.openTask) return Promise.reject(new Error("Aguarde a abertura atual."));
    const task = this.open(path, baudRate, owner);
    this.openTask = task;
    return task.finally(() => {
      if (this.openTask === task) this.openTask = null;
    });
  }
  private async open(path: string, baudRate: number, owner: string) {
    if (this.port || this.opening) throw new Error("Desconecte a porta atual antes de abrir outra.");
    this.sessionOwner = owner;
    this.opening = true;
    const decoder = new StringDecoder("utf8");
    let acquired = false;
    try {
      if (!(await this.list()).some((port) => port.path === path))
        throw new Error("Porta não encontrada na descoberta atual. Atualize a lista.");
      this.registry.acquire(path, this.sessionOwner);
      acquired = true;
      const port = this.create(path, baudRate);
      this.port = port;
      port.on("data", (data: Buffer) => {
        const text = decoder.write(data);
        this.onData?.(text);
        this.record(text, "rx");
      });
      port.on("error", (error) => this.record(`Erro serial: ${error.message}\n`, "system"));
      port.once("close", () => {
        const remaining = decoder.end();
        if (remaining) this.record(remaining, "rx");
        if (this.port !== port) return;
        this.registry.release(path, this.sessionOwner);
        this.port = null;
        this.record(`Porta ${path} desconectada.\n`, "system");
        this.emit({ type: "serial-state", path: null });
      });
      await new Promise<void>((resolve, reject) => port.open((error) => (error ? reject(error) : resolve())));
      this.record(`Porta ${path} aberta em ${baudRate} baud.\n`, "system");
      this.emit({ type: "serial-state", path });
    } catch (error) {
      if (acquired) this.registry.release(path, this.sessionOwner);
      this.port = null;
      throw error;
    } finally {
      this.opening = false;
    }
  }
  async disconnect() {
    const port = this.port;
    if (this.opening) throw new Error("Aguarde a abertura da porta.");
    if (!port) return;
    if (port.isOpen)
      await new Promise<void>((resolve, reject) =>
        port.close((error) => (error ? reject(error) : resolve())),
      );
    else {
      this.registry.release(port.path, this.sessionOwner);
      this.port = null;
      this.emit({ type: "serial-state", path: null });
    }
  }
  async send(text: string, ending: "none" | "lf" | "cr" | "crlf", owner = "serial-monitor") {
    if (owner !== this.sessionOwner) throw new Error("Porta reservada pelo configurador Wheel Standard.");
    const port = this.port;
    if (!port?.isOpen) throw new Error("Conecte uma porta antes de enviar.");
    const endings = { none: "", lf: "\n", cr: "\r", crlf: "\r\n" };
    const data = text + endings[ending];
    if (Buffer.byteLength(data, "utf8") > 16384) throw new Error("Mensagem serial acima do limite.");
    await new Promise<void>((resolve, reject) =>
      port.write(data, (error) =>
        error ? reject(error) : port.drain((error) => (error ? reject(error) : resolve())),
      ),
    );
    this.record(data, "tx");
  }
  async reconcile(paths: string[]) {
    if (!this.opening && this.port && !paths.includes(this.port.path)) await this.disconnect();
  }
  async shutdown() {
    await this.openTask?.catch(() => {});
    await this.disconnect();
  }
  clear() {
    this.records = [];
  }
  log() {
    return this.records.map((row) => `${row.time} [${row.direction.toUpperCase()}] ${row.text}`).join("\n");
  }
}
