import { type ChildProcess, spawn } from "node:child_process";
import { join } from "node:path";
import { StringDecoder } from "node:string_decoder";
import type { LogChannel, WorkshopEvent } from "../../shared/workshop";

export type ProcessResult = {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  cancelled: boolean;
  durationMs: number;
  truncated?: boolean;
};
export class ProcessRunner {
  private child: ChildProcess | null = null;
  private cancelling = false;
  constructor(private emit: (event: WorkshopEvent) => void) {}
  get busy() {
    return this.child !== null;
  }
  log(text: string, stream: "stdout" | "stderr" | "system" = "system", channel: LogChannel = "build") {
    this.emit({ type: "log", text, stream, time: new Date().toISOString(), channel });
  }
  async run(
    executable: string,
    args: string[],
    options: {
      cwd: string;
      env?: NodeJS.ProcessEnv;
      timeoutMs?: number;
      channel?: LogChannel;
      quiet?: boolean;
      captureLimit?: number;
    },
  ): Promise<ProcessResult> {
    if (this.child) throw new Error("Outra operação de toolchain está em execução.");
    const started = Date.now();
    this.cancelling = false;
    const env: NodeJS.ProcessEnv = { ...process.env, ...options.env, LANG: "C", LC_ALL: "C" };
    for (const key of Object.keys(env))
      if (key.startsWith("ARDUINO_") || key === "NODE_OPTIONS") delete env[key];
    const log = (text: string, stream: "stdout" | "stderr" | "system" = "system") =>
      this.log(text, stream, options.channel);
    if (!options.quiet) log(`$ ${executable} ${args.map((arg) => JSON.stringify(arg)).join(" ")}\n`);
    return new Promise((resolve, reject) => {
      const child = spawn(executable, args, {
        cwd: options.cwd,
        env,
        shell: false,
        windowsHide: true,
        detached: process.platform !== "win32",
        stdio: ["ignore", "pipe", "pipe"],
      });
      this.child = child;
      const stdoutDecoder = new StringDecoder("utf8");
      const stderrDecoder = new StringDecoder("utf8");
      let stdout = "",
        stderr = "";
      let truncated = false;
      const limit = options.captureLimit ?? 4 * 1024 * 1024;
      const capture = (text: string, stream: "stdout" | "stderr") => {
        if (!text) return;
        if (stream === "stdout") {
          truncated ||= stdout.length + text.length > limit;
          stdout = (stdout + text).slice(-limit);
        } else {
          truncated ||= stderr.length + text.length > limit;
          stderr = (stderr + text).slice(-limit);
        }
        if (!options.quiet) log(text.slice(-65536), stream);
      };
      child.stdout?.on("data", (chunk) => capture(stdoutDecoder.write(chunk), "stdout"));
      child.stderr?.on("data", (chunk) => capture(stderrDecoder.write(chunk), "stderr"));
      const timer = setTimeout(
        () => {
          log("Tempo limite atingido; cancelando operação.\n");
          void this.cancel().catch((error) =>
            log(
              `Falha ao cancelar processo: ${error instanceof Error ? error.message : String(error)}\n`,
              "stderr",
            ),
          );
        },
        options.timeoutMs ?? 15 * 60 * 1000,
      );
      child.once("error", (error) => {
        clearTimeout(timer);
        if (this.child === child) this.child = null;
        reject(new Error(`Não foi possível executar a ferramenta: ${error.message}`));
      });
      child.once("close", (exitCode) => {
        clearTimeout(timer);
        capture(stdoutDecoder.end(), "stdout");
        capture(stderrDecoder.end(), "stderr");
        const cancelled = this.cancelling;
        if (this.child === child) this.child = null;
        if (!options.quiet)
          log(cancelled ? "Operação cancelada.\n" : `Processo encerrado com código ${exitCode}.\n`);
        resolve({ stdout, stderr, exitCode, cancelled, durationMs: Date.now() - started, truncated });
      });
    });
  }
  async cancel(): Promise<boolean> {
    const child = this.child;
    if (!child?.pid) return false;
    this.cancelling = true;
    if (process.platform === "win32") {
      const pid = child.pid;
      await new Promise<void>((resolve, reject) => {
        const killer = spawn(
          join(process.env.SystemRoot ?? "C:\\Windows", "System32", "taskkill.exe"),
          ["/PID", String(pid), "/T", "/F"],
          { shell: false, windowsHide: true, stdio: "ignore" },
        );
        killer.once("error", reject);
        killer.once("close", () => resolve());
      });
    } else {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        child.kill("SIGTERM");
      }
      const pid = child.pid;
      const timer = setTimeout(() => {
        if (this.child === child) {
          try {
            process.kill(-pid, "SIGKILL");
          } catch {
            child.kill("SIGKILL");
          }
        }
      }, 2000);
      timer.unref();
    }
    return true;
  }
}
