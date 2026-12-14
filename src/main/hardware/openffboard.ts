// Independently implemented public text protocol; no configurator source is copied.
export class OpenFFBoardQueue {
  private pending: {
    command: string;
    resolve: (value: string) => void;
    reject: (error: Error) => void;
  } | null = null;
  private buffer = "";
  private tail: Promise<unknown> = Promise.resolve();
  private failed = false;
  constructor(
    private send: (command: string) => Promise<void>,
    private timeout = 1500,
  ) {}
  feed(text: string) {
    this.buffer += text;
    if (this.buffer.length > 8192) return this.abort("Resposta CDC acima do limite.");
    let end = this.buffer.indexOf("]\n");
    while (end >= 0) {
      const frame = this.buffer.slice(0, end + 1).replace(/\r/g, "");
      this.buffer = this.buffer.slice(end + 2);
      const pending = this.pending;
      if (pending && frame === `[${pending.command}|ERR]`)
        pending.reject(new Error("Firmware recusou a operação."));
      else if (pending && frame.startsWith(`[${pending.command}|`)) {
        const value = frame.slice(pending.command.length + 2, -1);
        if (value === "NOT_FOUND" || value === "None") pending.reject(new Error("Capacidade indisponível."));
        else pending.resolve(value);
      }
      end = this.buffer.indexOf("]\n");
    }
  }
  abort(message = "Sessão CDC encerrada.") {
    this.failed = true;
    this.pending?.reject(new Error(message));
  }
  query(command: string): Promise<string> {
    const task = this.tail.then(async () => {
      if (this.failed) throw new Error("Reconecte a CDC para recuperar a sessão.");
      return new Promise<string>((resolve, reject) => {
        const timer = setTimeout(
          () => this.abort("Timeout CDC; reconecte antes de continuar."),
          this.timeout,
        );
        const finish = (fn: () => void) => {
          clearTimeout(timer);
          this.pending = null;
          fn();
        };
        this.pending = {
          command,
          resolve: (v) => finish(() => resolve(v)),
          reject: (e) => finish(() => reject(e)),
        };
        void this.send(command).catch((e: Error) => this.abort(e.message));
      });
    });
    this.tail = task.catch(() => {});
    return task;
  }
}
