import { Download, Pause, Play, Plug, RefreshCw, Send, Unplug } from "lucide-react";
import { useState } from "react";
import type { SerialRecord } from "../../shared/workshop";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { WorkshopFeedback } from "../workshop/WorkshopFeedback";
import { useWorkshop } from "../workshop/WorkshopProvider";

export function SerialMonitor() {
  const w = useWorkshop();
  const [port, setPort] = useState("");
  const [baud, setBaud] = useState(115200);
  const [timestamp, setTimestamp] = useState(true);
  const [ending, setEnding] = useState<"none" | "lf" | "cr" | "crlf">("lf");
  const [paused, setPaused] = useState(false);
  const [frozen, setFrozen] = useState<SerialRecord[]>([]);
  const [text, setText] = useState("");
  const records = paused ? frozen : w.records;
  return (
    <div className="page serial-page">
      <div className="workshop-heading">
        <div>
          <span className="eyebrow">DEVELOPMENT / LIVE SERIAL I/O</span>
          <h1>
            SERIAL MONITOR<span className="accent-text">.</span>
          </h1>
        </div>
        <span className={`badge ${w.serialPath ? "status-success" : "muted"}`}>
          {w.serialPath ? `CONECTADO / ${w.serialPath}` : "DESCONECTADO"}
        </span>
      </div>
      <WorkshopFeedback />
      <div className="notice serial-warning">
        <Plug size={18} />
        <div>
          <strong>A abertura da porta pode reiniciar algumas placas.</strong>
          <p>
            Sinais DTR/RTS podem causar reset. Confirme o dispositivo antes de conectar. Nenhum texto é
            enviado automaticamente.
          </p>
        </div>
      </div>
      <div className="serial-toolbar">
        <label>
          Porta
          <select
            aria-label="Porta serial"
            value={w.serialPath ?? port}
            disabled={!!w.serialPath}
            onChange={(event) => setPort(event.target.value)}
          >
            <option value="">Selecione uma porta detectada</option>
            {w.discovery.ports.map((item) => (
              <option value={item.path} key={item.path}>
                {item.path}
                {item.manufacturer ? ` · ${item.manufacturer}` : ""}
              </option>
            ))}
          </select>
        </label>
        <Button
          variant="outline"
          size="icon"
          aria-label="Detectar portas e dispositivos"
          disabled={w.busy}
          onClick={() =>
            void w.perform(async () => {
              const data = await w.api.discovery();
              w.setDiscovery(data);
              if (!port && data.ports.length) setPort(data.ports[0].path);
            })
          }
        >
          <RefreshCw size={16} />
        </Button>
        <label>
          Baud rate
          <select
            aria-label="Baud rate"
            value={baud}
            disabled={!!w.serialPath}
            onChange={(event) => setBaud(Number(event.target.value))}
          >
            {[
              300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600, 1000000,
              2000000,
            ].map((value) => (
              <option value={value} key={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        {w.serialPath ? (
          <Button
            variant="outline"
            disabled={w.busy}
            onClick={() => void w.perform(() => w.api.serialDisconnect())}
          >
            <Unplug size={16} />
            Desconectar
          </Button>
        ) : (
          <Button
            disabled={!port || w.busy}
            onClick={() =>
              void w.perform(async () => {
                await w.api.serialConnect(port, baud);
              })
            }
          >
            <Plug size={16} />
            Conectar
          </Button>
        )}
      </div>
      <div className="serial-console-controls">
        <label className="inline-check">
          <input
            type="checkbox"
            checked={timestamp}
            onChange={(event) => setTimestamp(event.target.checked)}
          />
          Timestamp
        </label>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (!paused) setFrozen(w.records);
            setPaused(!paused);
          }}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}{" "}
          {paused ? "Retomar exibição" : "Pausar exibição"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            void w.perform(async () => {
              await w.api.serialClear();
              w.setRecords([]);
              setFrozen([]);
            })
          }
        >
          Limpar console
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            void w.perform(async () => {
              const path = await w.api.exportSerialLog();
              if (path) w.setNotice(`Log serial exportado: ${path}`);
            })
          }
        >
          <Download size={14} />
          Exportar log
        </Button>
      </div>
      {paused && (
        <p className="mode-notice">Exibição pausada. A recepção e o log limitado continuam ativos.</p>
      )}
      <pre role="log" className="serial-output" aria-label="Console serial" aria-live="off">
        {records.length
          ? records.map((record, index) => (
              <span
                key={index}
                className={
                  record.direction === "system" ? "muted" : record.direction === "tx" ? "status-info" : ""
                }
              >
                {timestamp && `${new Date(record.time).toLocaleTimeString()} `}[
                {record.direction.toUpperCase()}] {record.text}
                {record.text.endsWith("\n") ? "" : "\n"}
              </span>
            ))
          : "Nenhum dado recebido. Selecione uma porta e conecte manualmente."}
      </pre>
      <form
        className="serial-send"
        onSubmit={(event) => {
          event.preventDefault();
          void w.perform(async () => {
            await w.api.serialSend(text, ending);
            setText("");
          });
        }}
      >
        <Input
          aria-label="Texto para envio serial"
          placeholder="Texto para envio manual"
          maxLength={4096}
          value={text}
          disabled={!w.serialPath}
          onChange={(event) => setText(event.target.value)}
        />
        <select
          aria-label="Final de linha"
          value={ending}
          onChange={(event) => setEnding(event.target.value as typeof ending)}
        >
          <option value="none">Sem final de linha</option>
          <option value="lf">LF</option>
          <option value="cr">CR</option>
          <option value="crlf">CRLF</option>
        </select>
        <Button disabled={!w.serialPath || w.busy} type="submit">
          <Send size={15} />
          Enviar
        </Button>
      </form>
      <p className="muted footnote">
        Log limitado a 2.000 registros / 524.288 caracteres no processo principal. Portas têm posse exclusiva
        por módulo; desconecte o monitor antes de uma futura operação de gravação. A compilação Arduino não
        abre portas.
      </p>
      <section className="panel discovered-hardware">
        <div className="section-heading">
          <div>
            <span className="eyebrow">PASSIVE DISCOVERY</span>
            <h2>HARDWARE IDENTIFICADO</h2>
          </div>
        </div>
        {w.discovery.warnings.map((warning) => (
          <p key={warning} className="status-warning">
            {warning}
          </p>
        ))}
        {w.discovery.ports.map((item) => (
          <div className="hardware-row" key={item.path}>
            <span className="badge">COM / SERIAL</span>
            <strong>{item.path}</strong>
            <span>{item.manufacturer || "Fabricante não informado"}</span>
            {item.vendorId && (
              <code>
                VID:{item.vendorId} PID:{item.productId ?? "—"}
              </code>
            )}
          </div>
        ))}
        {w.discovery.devices.map((item, index) => (
          <div className="hardware-row" key={`${item.kind}-${item.path}-${index}`}>
            <span className="badge">{item.kind.toUpperCase()}</span>
            <strong>{item.product || "Nome não informado pelo dispositivo"}</strong>
            <span>{item.manufacturer ?? ""}</span>
            {item.vendorId !== undefined && (
              <code>
                VID:{item.vendorId.toString(16).padStart(4, "0")} PID:
                {item.productId === undefined
                  ? "não informado"
                  : item.productId.toString(16).padStart(4, "0")}
              </code>
            )}
          </div>
        ))}
        {!w.discovery.ports.length && !w.discovery.devices.length && (
          <p className="muted">
            Nenhuma descoberta executada ou nenhum dispositivo acessível encontrado. Use o botão de
            atualização. Interfaces USB não são tratadas automaticamente como COM.
          </p>
        )}
        <p className="footnote muted">
          HID e USB DFU são enumerados sem sessões de controle ou alteração de drivers. Identificação de
          programadores externos permanece planejada.
        </p>
      </section>
    </div>
  );
}
