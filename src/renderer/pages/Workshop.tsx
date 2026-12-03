import {
  Braces,
  ChevronRight,
  Download,
  FilePlus2,
  FolderOpen,
  Play,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Upload,
  X,
} from "lucide-react";
import type { editor } from "monaco-editor";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { FirmwareFile } from "../../shared/workshop";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { FileExplorer } from "../workshop/FileExplorer";
import { WorkshopFeedback } from "../workshop/WorkshopFeedback";
import { useWorkshop } from "../workshop/WorkshopProvider";

const CodeEditor = lazy(() =>
  import("../workshop/CodeEditor").then((module) => ({ default: module.CodeEditor })),
);

export function Workshop() {
  const w = useWorkshop();
  const [mode, setMode] = useState<"arduino" | "project" | "flash">("arduino");
  const [method, setMethod] = useState("none");
  const [firmware, setFirmware] = useState<FirmwareFile | null>(null);
  const [form, setForm] = useState<"sketch" | "file" | null>(null);
  const [name, setName] = useState("");
  const [closingTab, setClosingTab] = useState<string | null>(null);
  const [consoleTab, setConsoleTab] = useState<"output" | "errors">("output");
  const [consoleHeight, setConsoleHeight] = useState(180);
  const codeEditor = useRef<editor.IStandaloneCodeEditor | null>(null);
  const consoleRef = useRef<HTMLPreElement>(null);
  const initialBoardLoad = useRef("");
  const unsaved = w.tabs.filter((tab) => tab.text !== tab.saved);
  useEffect(() => {
    if (w.tool && !w.boardsLoaded && !w.busy && initialBoardLoad.current !== w.tool.path) {
      initialBoardLoad.current = w.tool.path;
      void w.perform(w.loadBoards);
    }
  }, [w]);
  useEffect(() => {
    setMode(w.project?.mode ?? "arduino");
  }, [w.project?.mode]);
  useEffect(() => {
    if (w.logs.length && consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
  }, [w.logs]);
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!w.busy) void w.perform(() => (event.shiftKey ? w.saveAll() : w.saveFile()));
      }
      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        if (w.project && !w.busy) {
          setName("");
          setForm("file");
        }
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [w]);
  const requestClose = (path: string) => {
    const tab = w.tabs.find((item) => item.path === path);
    if (tab && tab.text !== tab.saved) setClosingTab(path);
    else w.closeTab(path);
  };
  const submit = async () => {
    if (form === "sketch") await w.acceptProject(await w.api.newSketch(name));
    else {
      const source = await w.api.createFile(name);
      w.setProject(await w.api.refreshFiles());
      await w.openFile(source.path);
    }
    setForm(null);
  };
  return (
    <div className="page workshop-page">
      <div className="workshop-heading">
        <div>
          <span className="eyebrow">DEVELOPMENT / SOURCE TO FIRMWARE</span>
          <h1>
            DSW WORKSHOP<span className="accent-text">.</span>
          </h1>
        </div>
        <div className="toolbar">
          <Button
            variant="outline"
            disabled={w.busy}
            onClick={() => void w.perform(async () => w.acceptProject(await w.api.openProject()))}
          >
            <FolderOpen size={16} />
            Abrir projeto
          </Button>
          <Button
            disabled={w.busy}
            onClick={() => {
              setForm("sketch");
              setName("Blink");
            }}
          >
            <FilePlus2 size={16} />
            Novo sketch
          </Button>
        </div>
      </div>
      <WorkshopFeedback />
      <div className="workshop-toolbar">
        <label>
          Modo
          <select
            aria-label="Modo de projeto"
            value={mode}
            onChange={(event) => setMode(event.target.value as typeof mode)}
          >
            <option value="arduino">Arduino Mode</option>
            <option value="project">Project Mode</option>
            <option value="flash">Flash Mode</option>
          </select>
        </label>
        <label>
          Controladora / placa
          <select
            aria-label="Placa alvo"
            disabled={w.busy}
            value={w.fqbn.split(":").slice(0, 3).join(":")}
            onChange={(event) => void w.perform(() => w.selectBoard(event.target.value))}
          >
            <option value="">Carregar placas instaladas</option>
            {w.boards.map((board) => (
              <option value={board.fqbn} key={board.fqbn}>
                {board.name}
              </option>
            ))}
          </select>
        </label>
        <Button
          variant="outline"
          size="icon"
          disabled={w.busy || !w.tool}
          aria-label="Consultar placas instaladas"
          onClick={() => void w.perform(w.loadBoards)}
        >
          <RefreshCw size={15} />
        </Button>
        <label>
          Build
          <select
            aria-label="Configuração de build"
            value={w.configuration}
            onChange={(event) => w.setConfiguration(event.target.value as "release" | "debug")}
          >
            <option value="release">Release</option>
            <option value="debug">Debug</option>
          </select>
        </label>
        <label>
          Adaptador de gravação
          <select
            aria-label="Adaptador de gravação"
            value={method}
            onChange={(event) => setMethod(event.target.value)}
          >
            <option value="none">Sem adaptador validado</option>
            <option value="avrdude">AVRDUDE · planejado</option>
            <option value="dfu-util">DFU-util · planejado</option>
            <option value="st-link">ST-Link · planejado</option>
            <option value="openocd">OpenOCD · planejado</option>
            <option value="esptool">esptool · planejado</option>
          </select>
        </label>
        <div className="workshop-build-buttons">
          <Button
            disabled={
              w.busy ||
              !w.project?.trusted ||
              !w.fqbn ||
              unsaved.length > 0 ||
              mode !== "arduino" ||
              w.project.system !== "arduino"
            }
            onClick={() => {
              setConsoleTab("output");
              void w.perform(w.doBuild);
            }}
          >
            <Play size={15} />
            Build
          </Button>
          <Button
            variant="outline"
            disabled
            title="Nenhum adaptador de gravação foi validado. Nenhum dispositivo será gravado."
          >
            <Upload size={15} />
            Upload
          </Button>
          {w.busy && (
            <Button
              variant="outline"
              aria-label="Cancelar operação"
              onClick={() => void w.perform(() => w.api.cancel())}
            >
              <Square size={14} />
            </Button>
          )}
        </div>
      </div>
      {mode === "arduino" && w.boardsLoaded && w.boards.length === 0 && (
        <div className="mode-notice empty-boards" role="status">
          <div>
            <strong>Nenhuma controladora instalada.</strong>
            <p>
              Detectar o Arduino CLI não instala suporte a placas. Abra o Board Manager, configure as fontes,
              atualize os índices e instale um pacote.
            </p>
          </div>
          <Link to="/boards" className="back-link">
            Abrir Board Manager <ChevronRight size={15} />
          </Link>
        </div>
      )}
      {mode === "arduino" && w.boardDetails && w.boardDetails.options.length > 0 && (
        <section className="panel board-options" aria-label="Opções da controladora">
          <div>
            <strong>{w.boardDetails.name}</strong>
            <p className="muted">
              Opções fornecidas pelo core instalado. Método de gravação é apenas configuração; Upload
              permanece bloqueado.
            </p>
          </div>
          <div className="board-options-grid">
            {w.boardDetails.options.map((option) => (
              <label key={option.id}>
                {option.label}
                <select
                  aria-label={option.label}
                  disabled={w.busy}
                  value={
                    option.values.find((value) => value.selected)?.value ?? option.values[0]?.value ?? ""
                  }
                  onChange={(event) =>
                    void w.perform(() => w.changeBoardOption(option.id, event.target.value))
                  }
                >
                  {option.values.map((value) => (
                    <option key={value.value} value={value.value}>
                      {value.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </section>
      )}
      <div className="workshop-context">
        <span>{w.tool ? `ARDUINO CLI ${w.tool.version}` : "ARDUINO CLI NÃO CONFIGURADO"}</span>
        <span>
          {w.project ? `${w.project.system.toUpperCase()} / ${w.project.name}` : "NENHUM PROJETO ABERTO"}
        </span>
        <Link to="/boards">
          Board Manager
          <ChevronRight size={13} />
        </Link>
      </div>
      {w.project && (
        <div className={`workspace-trust ${w.project.trusted ? "trusted" : ""}`}>
          <div>
            {w.project.trusted ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
            <span>
              <strong>
                {w.project.trusted
                  ? "Workspace confiável nesta sessão"
                  : "Modo de inspeção — execução bloqueada"}
              </strong>
              <small title={w.project.root}>{w.project.root}</small>
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={w.busy}
            onClick={() => void w.perform(async () => w.setProject(await w.api.trust(!w.project?.trusted)))}
          >
            {w.project.trusted ? "Revogar confiança" : "Revisar e confiar"}
          </Button>
        </div>
      )}
      {mode === "flash" && (
        <div className="panel flash-file">
          <Button
            variant="outline"
            onClick={() => void w.perform(async () => setFirmware(await w.api.selectFirmware()))}
          >
            <FolderOpen size={15} />
            Selecionar firmware compilado
          </Button>
          {firmware && (
            <div>
              <strong>{firmware.name}</strong>
              <p>
                {firmware.size.toLocaleString()} bytes · SHA-256: {firmware.sha256}
              </p>
              <p>{firmware.path}</p>
            </div>
          )}
          <p className="muted">
            Inspeção de arquivo apenas. Upload indisponível e nenhum dispositivo será gravado.
          </p>
        </div>
      )}
      {mode !== "arduino" && (
        <div className="mode-notice">
          <Braces size={17} />
          {mode === "project"
            ? "Project Mode preserva PlatformIO, CMake e Make. Seus adaptadores ainda não executam builds. Você pode inspecionar e editar os arquivos."
            : "Flash Mode é uma estrutura para artefatos compilados. A gravação permanece indisponível; selecione os artefatos do último build para exportar."}
        </div>
      )}
      <div className="workbench">
        <aside className="workshop-explorer">
          <div className="explorer-heading">
            <span>EXPLORER</span>
            <div>
              <button
                type="button"
                aria-label="Criar arquivo"
                disabled={!w.project || w.busy}
                onClick={() => {
                  setForm("file");
                  setName("");
                }}
              >
                <FilePlus2 size={14} />
              </button>
              <button
                type="button"
                aria-label="Atualizar arquivos"
                disabled={!w.project || w.busy}
                onClick={() => void w.perform(async () => w.setProject(await w.api.refreshFiles()))}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>
          <FileExplorer />
          <div className="explorer-footnote">Nenhum script é executado ao abrir arquivos.</div>
        </aside>
        <div className="workshop-editor-area">
          <div className="editor-tabbar">
            <div className="editor-tabs" role="tablist" aria-label="Arquivos abertos">
              {w.tabs.map((tab) => (
                <div className={`editor-tab ${w.activeFile === tab.path ? "active" : ""}`} key={tab.path}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={w.activeFile === tab.path}
                    title={tab.path}
                    onClick={() => w.setActiveFile(tab.path)}
                  >
                    {tab.path.split("/").at(-1)}
                    {tab.text !== tab.saved && (
                      <span role="img" className="dirty-dot" aria-label="Não salvo">
                        ●
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Fechar ${tab.path}`}
                    onClick={() => requestClose(tab.path)}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
            <div className="editor-actions">
              <button
                type="button"
                aria-label="Buscar no código"
                onClick={() => void codeEditor.current?.getAction("actions.find")?.run()}
              >
                <Search size={15} />
              </button>
              <button
                type="button"
                aria-label="Substituir no código"
                onClick={() =>
                  void codeEditor.current?.getAction("editor.action.startFindReplaceAction")?.run()
                }
              >
                H
              </button>
              <button
                type="button"
                aria-label="Salvar arquivo"
                title="Ctrl+S · Ctrl+Shift+S salva todos"
                disabled={w.busy || !w.activeFile}
                onClick={() => void w.perform(() => w.saveFile())}
              >
                <Save size={15} />
              </button>
            </div>
          </div>
          <div className="code-editor">
            <Suspense fallback={<div className="editor-empty">Carregando editor…</div>}>
              <CodeEditor
                onReady={(editor) => {
                  codeEditor.current = editor;
                }}
              />
            </Suspense>
          </div>
        </div>
      </div>
      <section className="build-console" style={{ height: consoleHeight }}>
        <div className="console-heading">
          <div className="console-tabs">
            <button
              type="button"
              className={consoleTab === "output" ? "selected" : ""}
              onClick={() => setConsoleTab("output")}
            >
              OUTPUT
            </button>
            <button
              type="button"
              className={consoleTab === "errors" ? "selected" : ""}
              onClick={() => setConsoleTab("errors")}
            >
              PROBLEMS ({w.lastBuild?.diagnostics.length ?? 0})
            </button>
            <span>
              {w.lastBuild
                ? `${w.lastBuild.status.toUpperCase()} / ${(w.lastBuild.durationMs / 1000).toFixed(1)}s`
                : "NENHUM BUILD EXECUTADO"}
            </span>
          </div>
          <div>
            <label className="console-size">
              Altura
              <input
                type="range"
                aria-label="Altura do console"
                min={120}
                max={450}
                value={consoleHeight}
                onChange={(event) => setConsoleHeight(Number(event.target.value))}
              />
            </label>
            <button type="button" onClick={() => w.setLogs([])}>
              Limpar
            </button>
            <button
              type="button"
              aria-label="Exportar log do build"
              onClick={() => void w.perform(() => w.api.exportBuildLog())}
            >
              <Download size={14} />
            </button>
          </div>
        </div>
        {consoleTab === "output" ? (
          <pre role="log" ref={consoleRef} className="tool-output" aria-label="Console de compilação">
            {w.logs.length
              ? w.logs.map((row, index) => (
                  <span
                    key={index}
                    className={
                      row.stream === "stderr" ? "status-error" : row.stream === "system" ? "muted" : ""
                    }
                  >
                    {row.text}
                  </span>
                ))
              : "A saída real do compilador aparecerá aqui. Nenhum processo foi iniciado."}
          </pre>
        ) : (
          <div className="build-problems">
            {w.lastBuild?.diagnostics.length ? (
              w.lastBuild.diagnostics.map((item, index) => (
                <button
                  type="button"
                  key={index}
                  className={item.severity === "error" ? "status-error" : "status-warning"}
                  onClick={() => {
                    if (item.file) void w.perform(() => w.openFile(item.file as string));
                  }}
                >
                  {item.file && `${item.file}:${item.line}:${item.column} · `}
                  {item.message}
                </button>
              ))
            ) : (
              <p>Nenhum diagnóstico de compilação disponível.</p>
            )}
          </div>
        )}
      </section>
      <div className="workshop-statusbar">
        <span>{w.project?.trusted ? "TRUSTED" : "RESTRICTED"}</span>
        <span>{unsaved.length} arquivo(s) não salvo(s)</span>
        <span>SERIAL: {w.serialPath ?? "DESCONECTADO"}</span>
        {w.lastBuild?.memory.map((memory) => (
          <span
            key={memory.kind}
            title="Uso estático reportado pelo Arduino CLI. Não mede heap/pilha em execução; o tamanho completo da imagem pode incluir outras seções."
          >
            {memory.kind.toUpperCase()}: {memory.used.toLocaleString()} / {memory.total.toLocaleString()} B (
            {((memory.used / memory.total) * 100).toFixed(1)}%)
          </span>
        ))}
        <Button
          variant="ghost"
          size="sm"
          disabled={w.busy || !w.lastBuild?.artifacts.length || w.lastBuild.status !== "success"}
          onClick={() =>
            void w.perform(async () => {
              const path = await w.api.exportArtifacts();
              if (path) w.setNotice(`Artefatos exportados: ${path}`);
            })
          }
        >
          <Download size={13} />
          Exportar artefatos
        </Button>
      </div>
      {mode === "arduino" && w.boardDetails && (
        <label className="fqbn-field">
          FQBN (inclui opções da placa, quando necessárias)
          <Input aria-label="FQBN" value={w.fqbn} readOnly placeholder="Selecione uma placa instalada" />
        </label>
      )}
      <Dialog
        open={form !== null}
        onOpenChange={(open) => {
          if (!open) setForm(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form === "sketch" ? "Criar sketch Blink" : "Criar arquivo"}</DialogTitle>
            <DialogDescription>
              {form === "sketch"
                ? "Escolha o nome. Em seguida, selecione a pasta de destino. O projeto começa sem confiança para executar builds."
                : "Caminho relativo dentro do projeto. Exemplo: src/controller.cpp. Arquivos existentes não serão sobrescritos."}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void w.perform(submit);
            }}
          >
            {w.error && (
              <p className="status-error" role="alert">
                {w.error}
              </p>
            )}
            <label>
              {form === "sketch" ? "Nome do sketch" : "Caminho do arquivo"}
              <Input
                autoFocus
                aria-label={form === "sketch" ? "Nome do sketch" : "Caminho do arquivo"}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={w.busy || !name.trim()}>
                Criar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={closingTab !== null}
        onOpenChange={(open) => {
          if (!open) setClosingTab(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Descartar alterações?</DialogTitle>
            <DialogDescription>
              {closingTab} tem alterações não salvas. Fechar esta aba descartará o rascunho.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClosingTab(null)}>
              Continuar editando
            </Button>
            <Button
              onClick={() => {
                if (closingTab) w.closeTab(closingTab);
                setClosingTab(null);
              }}
            >
              Descartar e fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
