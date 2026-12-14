import { HIDAsync } from "node-hid";
import type { HardwareSnapshot } from "../../shared/hardware";
import {
  decodeWheelReport,
  emptyWheelState,
  readCommand,
  type WheelValues,
  wheelCandidate,
  wheelFields,
  wheelValuesSchema,
  writeCommand,
} from "../../shared/wheel";
import { OpenFFBoardQueue } from "./openffboard";
import type { SerialMonitorService } from "./serial";

const diagnostics = [
  "ffbdiag.encoder",
  "ffbdiag.mode",
  "ffbdiag.pid",
  "ffbdiag.resources",
  "ffbdiag.storage",
  "ffbdiag.timing",
];
export class WheelStandard {
  state = emptyWheelState();
  private queue: OpenFFBoardQueue | null = null;
  private hid: HIDAsync | null = null;
  private serialId: string | null = null;
  private operating = false;
  private lastInput = 0;
  private nextPollAt = 0;
  private operationDone: Promise<void> = Promise.resolve();
  constructor(
    private serial: SerialMonitorService,
    private snapshot: () => HardwareSnapshot,
  ) {}
  get active() {
    return this.operating || this.state.connected;
  }
  private async exclusive<T>(task: () => Promise<T>) {
    if (this.operating) throw new Error("Aguarde a operação Wheel Standard atual.");
    this.operating = true;
    let complete = () => {};
    this.operationDone = new Promise<void>((resolve) => {
      complete = resolve;
    });
    this.state.busy = true;
    try {
      return await task();
    } catch (error) {
      this.state.error = error instanceof Error ? error.message : "Falha CDC.";
      throw error;
    } finally {
      this.operating = false;
      this.state.busy = false;
      complete();
    }
  }
  async connect(id: string) {
    return this.exclusive(async () => {
      if (this.state.connected) throw new Error("Desconecte a sessão atual.");
      const snapshot = this.snapshot();
      const item = snapshot.interfaces.find(
        (i) => i.id === id && i.transport === "serial" && wheelCandidate(i),
      );
      if (!item?.path || snapshot.sources.serial !== "ready")
        throw new Error("Selecione uma CDC candidata enumerada.");
      this.state = emptyWheelState();
      this.state.busy = true;
      try {
        await this.serial.connect(item.path, 115200, "wheel-standard");
        this.serialId = item.id;
        const queue = new OpenFFBoardQueue((command) => this.serial.send(command, "lf", "wheel-standard"));
        this.queue = queue;
        this.serial.onData = (text) => queue.feed(text);
        const identity = await queue.query("sys.hwtype?");
        const version = await queue.query("sys.swver?");
        if (
          !identity.includes("DSW") ||
          !identity.includes("ESP32-S3") ||
          !identity.endsWith("0.4.0-exp2") ||
          version !== "1.17.1"
        )
          throw new Error("Firmware não compatível com Wheel Standard exp2 / OpenFFBoard 1.17.1.");
        // Standard-only command differentiates exp2 profiles with the same version.
        await queue.query("dswinput.map?0");
        this.state.identity = `${identity} / OpenFFBoard ${version}`;
        this.state.connected = true;
        this.state.identified = true;
        await this.readConfiguration();
        await this.readDiagnostics();
      } catch (error) {
        await this.close();
        throw error;
      }
    });
  }
  private requireQueue() {
    if (!this.state.identified || !this.queue || !this.serial.path)
      throw new Error("Conecte e identifique o Wheel Standard.");
    return this.queue;
  }
  private async readConfiguration() {
    const queue = this.requireQueue();
    this.state.values = {};
    for (const [key] of wheelFields) {
      const text = await queue.query(readCommand(key));
      if (!/^-?\d+$/.test(text)) throw new Error("Resposta de configuração inválida.");
      const value = Number(text);
      // Factory defaults can be readable but outside the SET allowlist (e.g. filter frequency=500).
      if (!Number.isSafeInteger(value) || Math.abs(value) > 2147483647)
        throw new Error("Valor de configuração fora do limite de leitura.");
      this.state.values[key] = value;
    }
    this.state.error = "";
  }
  private async readDiagnostics() {
    const queue = this.requireQueue();
    for (const key of diagnostics) this.state.diagnostics[key] = await queue.query(`${key}?`);
    this.state.updatedAt = Date.now();
  }
  async poll(slow: boolean) {
    if (this.operating || !this.state.connected) return this.state;
    if (Date.now() < this.nextPollAt) return this.state;
    if (Date.now() - (this.state.updatedAt ?? 0) < (slow ? 15000 : 3000)) return this.state;
    this.nextPollAt = Date.now() + (slow ? 15000 : 3000);
    try {
      await this.exclusive(() => this.readDiagnostics());
    } catch {
      this.nextPollAt = Date.now() + 30000;
    }
    return this.state;
  }
  async refresh() {
    await this.exclusive(async () => {
      await this.readConfiguration();
      await this.readDiagnostics();
    });
    return this.state;
  }
  async apply(values: WheelValues) {
    wheelValuesSchema.parse(values);
    return this.exclusive(async () => {
      const queue = this.requireQueue();
      const merged = { ...this.state.values, ...values };
      for (const key of Object.keys(values)) {
        if (/\.(min|max)\?/.test(key)) {
          const low = merged[key.replace(/\.(min|max)\?/, ".min?")];
          const high = merged[key.replace(/\.(min|max)\?/, ".max?")];
          if (low === undefined || high === undefined || low >= high)
            throw new Error("Defina mínimo menor que máximo para o canal antes de aplicar.");
        }
      }
      if ((await queue.query("ffbdiag.mode?")) !== "numeric-only-disabled")
        throw new Error("Configuração bloqueada enquanto atuação lógica estiver ativa.");
      for (const [key, value] of Object.entries(values)) {
        if ((await queue.query(writeCommand(key, value))) !== "OK")
          throw new Error(`Ajuste recusado: ${key}`);
        // Invalidate old readback until this write has been verified.
        delete this.state.values[key];
        const actual = await queue.query(readCommand(key));
        if (actual !== String(value))
          throw new Error(`Leitura divergente: ${key}. Operação parcial; releia a placa.`);
        this.state.values[key] = value;
      }
      await this.readDiagnostics();
      return this.state;
    });
  }
  async center() {
    await this.exclusive(async () => {
      const q = this.requireQueue();
      if (!(await q.query("ffbdiag.encoder?")).includes("ready=1"))
        throw new Error("Encoder não pronto. Centralização indisponível.");
      if ((await q.query("ffbdiag.mode?")) !== "numeric-only-disabled")
        throw new Error("Centralização bloqueada durante atuação lógica.");
      if ((await q.query("axis.zeroenc?")) !== "OK") throw new Error("Centralização recusada.");
      await this.readDiagnostics();
    });
    return this.state;
  }
  async startHid(id: string) {
    return this.exclusive(async () => {
      this.requireQueue();
      const snapshot = this.snapshot();
      const item = snapshot.interfaces.find(
        (i) => i.id === id && i.transport === "hid" && i.category === "game" && wheelCandidate(i),
      );
      if (!item?.path || snapshot.sources.hid !== "ready")
        throw new Error("Selecione uma interface HID candidata enumerada.");
      if (this.hid) return this.state;
      const handle = await HIDAsync.open(item.path);
      this.hid = handle;
      this.state.hid = "Aguardando report HID Standard (ID 1, 24 bytes)";
      handle.on("data", (data) => {
        const report = decodeWheelReport(data);
        if (!report || Date.now() - this.lastInput < 33) return;
        this.lastInput = Date.now();
        Object.assign(this.state, report, {
          inputAt: Date.now(),
          hid: "HID Standard · leitura direta · 8 eixos / 64 botões",
        });
      });
      handle.on("error", () => {
        this.state.hid = "Leitura HID interrompida; reconecte.";
        this.state.inputAt = null;
      });
      return this.state;
    });
  }
  async reconcile() {
    if (this.state.connected && !this.serial.path) await this.close();
  }
  private async closeHid() {
    const hid = this.hid;
    this.hid = null;
    await hid?.close().catch(() => {});
    this.state.inputAt = null;
    this.state.hid = "Leitura HID encerrada";
  }
  async stopHid() {
    await this.exclusive(() => this.closeHid());
    return this.state;
  }
  private async close() {
    this.queue?.abort();
    this.queue = null;
    this.serial.onData = null;
    await this.closeHid();
    if (this.serialId) await this.serial.disconnect();
    this.serialId = null;
    this.state.connected = false;
    this.state.identified = false;
    this.state.inputAt = null;
    this.state.hid = "Leitura HID encerrada";
  }
  async disconnect() {
    await this.operationDone;
    return this.exclusive(async () => {
      await this.close();
      return this.state;
    });
  }
}
