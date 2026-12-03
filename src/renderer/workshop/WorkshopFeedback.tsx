import { AlertTriangle, Check, Download, Square } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "../components/ui/button";
import { useWorkshop } from "./WorkshopProvider";
export function WorkshopFeedback() {
  const { error, notice } = useWorkshop();
  return (
    <>
      {error && (
        <div className="notice error" role="alert">
          <AlertTriangle size={17} />
          {error}
        </div>
      )}
      {notice && (
        <div className="notice success" role="status">
          <Check size={17} />
          {notice}
        </div>
      )}
    </>
  );
}
export function OperationConsole() {
  const { api, packageLogs: logs, setPackageLogs: setLogs, busy, perform, setNotice } = useWorkshop();
  const output = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (logs.length && output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [logs]);
  return (
    <section className="operation-console" id="package-console">
      <div className="console-heading">
        <span>GERENCIAMENTO DE PACOTES / DOWNLOADS</span>
        <div>
          <Button variant="ghost" size="sm" onClick={() => setLogs([])}>
            Limpar exibição
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              void perform(async () => {
                const path = await api.exportPackageLog();
                if (path) setNotice(`Log exportado: ${path}`);
              })
            }
          >
            <Download size={14} />
            Log
          </Button>
          {busy && (
            <Button variant="outline" size="sm" onClick={() => void perform(() => api.cancel())}>
              <Square size={13} />
              Cancelar
            </Button>
          )}
        </div>
      </div>
      <pre ref={output} role="log" aria-label="Console de pacotes" className="tool-output">
        {logs.length
          ? logs.map((row, index) => (
              <span
                key={index}
                className={row.stream === "stderr" ? "status-error" : row.stream === "system" ? "muted" : ""}
              >
                {row.text}
              </span>
            ))
          : "Nenhuma saída. As mensagens reais das ferramentas serão exibidas aqui."}
      </pre>
    </section>
  );
}
