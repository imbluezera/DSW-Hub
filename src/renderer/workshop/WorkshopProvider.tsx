import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import type {
  Board,
  BoardDetails,
  BuildResult,
  Core,
  DiscoveryResult,
  Library,
  Project,
  SerialRecord,
  SourceFile,
  ToolInfo,
  WorkshopEvent,
} from "../../shared/workshop";
import { configuredFqbn } from "../../shared/workshop";

export type EditorTab = SourceFile & { saved: string };
function useWorkshopState() {
  const [project, setProject] = useState<Project | null>(null);
  const [tool, setTool] = useState<ToolInfo | null>(null);
  const [tabs, setTabs] = useState<EditorTab[]>([]);
  const [activeFile, setActiveFile] = useState("");
  const [boards, setBoards] = useState<Board[]>([]);
  const [boardDetails, setBoardDetails] = useState<BoardDetails | null>(null);
  const [boardsLoaded, setBoardsLoaded] = useState(false);
  const [boardRevision, setBoardRevision] = useState(0);
  const [cores, setCores] = useState<Core[]>([]);
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [discovery, setDiscovery] = useState<DiscoveryResult>({ ports: [], devices: [], warnings: [] });
  const [serialPath, setSerialPath] = useState<string | null>(null);
  const [records, setRecords] = useState<SerialRecord[]>([]);
  const [logs, setLogs] = useState<Extract<WorkshopEvent, { type: "log" }>[]>([]);
  const [packageLogs, setPackageLogs] = useState<Extract<WorkshopEvent, { type: "log" }>[]>([]);
  const [lastBuild, setLastBuild] = useState<BuildResult | null>(null);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fqbn, setFqbn] = useState("");
  const [configuration, setConfiguration] = useState<"release" | "debug">("release");
  const api = window.workshop;
  const perform = useCallback(async <T,>(task: () => Promise<T>): Promise<T | undefined> => {
    setError("");
    setNotice("");
    setPending((n) => n + 1);
    try {
      return await task();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return undefined;
    } finally {
      setPending((n) => n - 1);
    }
  }, []);
  useEffect(() => {
    if (!api) {
      setError("O Workshop requer o aplicativo Electron. Abra com npm run dev ou npm start.");
      return;
    }
    const unsubscribe = api.onEvent((event) => {
      if (event.type === "log") {
        const append = event.channel === "packages" ? setPackageLogs : setLogs;
        append((rows) => {
          const next = [...rows.slice(-599), event];
          let size = next.reduce((sum, row) => sum + row.text.length, 0);
          while (size > 1024 * 1024 && next.length > 1) size -= next.shift()?.text.length ?? 0;
          return next;
        });
      } else if (event.type === "boards-changed") setBoardRevision((revision) => revision + 1);
      else if (event.type === "serial")
        setRecords((rows) => {
          const next = [...rows.slice(-1999), event.record];
          let size = next.reduce((sum, row) => sum + row.text.length, 0);
          while (size > 512 * 1024 && next.length > 1) size -= next.shift()?.text.length ?? 0;
          return next;
        });
      else setSerialPath(event.path);
    });
    let alive = true;
    api
      .state()
      .then((state) => {
        if (!alive) return;
        setProject(state.project);
        setTool(state.tool);
        setSerialPath(state.serialPath);
        setRecords(state.serialRecords);
        setLastBuild(state.lastBuild);
      })
      .catch((cause) => {
        if (alive) setError(cause.message);
      });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!api) return;
    void api
      .dirty(tabs.filter((tab) => tab.text !== tab.saved).map((tab) => tab.path))
      .catch((cause) => setError(cause.message));
  }, [tabs]);
  const selectBoard = useCallback(async (fqbn: string) => {
    setBoardDetails(null);
    setFqbn("");
    if (!fqbn) return;
    const details = await api.boardDetails(fqbn);
    setBoardDetails(details);
    setFqbn(configuredFqbn(details));
  }, []);
  const loadBoards = useCallback(async () => {
    const rows = await api.boards();
    setBoards(rows);
    setBoardsLoaded(true);
    const selected = rows.some((row) => row.fqbn === fqbn.split(":").slice(0, 3).join(":"))
      ? fqbn
      : (rows[0]?.fqbn ?? "");
    await selectBoard(selected);
    return rows;
  }, [fqbn, selectBoard]);
  useEffect(() => {
    if (boardRevision && pending === 0) {
      setBoardRevision(0);
      setPending((count) => count + 1);
      void loadBoards()
        .catch((cause) => setError(cause instanceof Error ? cause.message : String(cause)))
        .finally(() => setPending((count) => count - 1));
    }
  }, [boardRevision, pending, loadBoards]);
  const acceptProject = async (next: Project | null) => {
    if (!next) return;
    setProject(next);
    setTabs([]);
    setActiveFile("");
    setLastBuild(null);
    const main = next.files.find((file) => file.path === `${next.name}.ino`) ?? next.files[0];
    if (main) {
      const source = await api.readFile(main.path);
      setTabs([{ ...source, saved: source.text }]);
      setActiveFile(main.path);
    }
  };
  const openFile = async (path: string) => {
    const existing = tabs.find((tab) => tab.path === path);
    if (!existing) {
      if (tabs.length >= 100) throw new Error("Feche uma aba antes de abrir mais arquivos (limite de 100).");
      const source = await api.readFile(path);
      setTabs((rows) => [...rows, { ...source, saved: source.text }]);
    }
    setActiveFile(path);
  };
  const saveFile = async (path = activeFile) => {
    const tab = tabs.find((item) => item.path === path);
    if (!tab) return;
    const saved = await api.saveFile(path, tab.text, tab.hash);
    setTabs((rows) => rows.map((item) => (item.path === path ? { ...saved, saved: saved.text } : item)));
    setNotice(`${path} salvo.`);
  };
  const saveAll = async () => {
    for (const tab of tabs.filter((item) => item.text !== item.saved)) await saveFile(tab.path);
  };
  const closeTab = (path: string) => {
    const remaining = tabs.filter((tab) => tab.path !== path);
    setTabs(remaining);
    if (activeFile === path) setActiveFile(remaining.at(-1)?.path ?? "");
  };
  const editText = (path: string, text: string) =>
    setTabs((rows) => rows.map((tab) => (tab.path === path ? { ...tab, text } : tab)));
  const doBuild = async () => {
    const result = await api.build(fqbn, configuration);
    setLastBuild(result);
    setNotice(
      result.status === "success"
        ? "Compilação concluída. Nenhum firmware foi gravado."
        : result.status === "cancelled"
          ? "Compilação cancelada."
          : "Compilação falhou. Consulte os diagnósticos e o console.",
    );
  };
  return {
    api,
    project,
    setProject,
    tool,
    setTool,
    tabs,
    activeFile,
    setActiveFile,
    boards,
    boardDetails,
    boardsLoaded,
    selectBoard,
    changeBoardOption: async (id: string, value: string) => {
      if (boardDetails) await selectBoard(configuredFqbn(boardDetails, { [id]: value }));
    },
    loadBoards,
    cores,
    setCores,
    libraries,
    setLibraries,
    discovery,
    setDiscovery,
    serialPath,
    records,
    setRecords,
    logs,
    setLogs,
    packageLogs,
    setPackageLogs,
    lastBuild,
    busy: pending > 0,
    error,
    setError,
    notice,
    setNotice,
    fqbn,
    setFqbn,
    configuration,
    setConfiguration,
    perform,
    acceptProject,
    openFile,
    saveFile,
    saveAll,
    closeTab,
    editText,
    doBuild,
  };
}
type WorkshopContextValue = ReturnType<typeof useWorkshopState>;
const WorkshopContext = createContext<WorkshopContextValue | null>(null);
export function WorkshopProvider({ children }: { children: ReactNode }) {
  const value = useWorkshopState();
  return <WorkshopContext.Provider value={value}>{children}</WorkshopContext.Provider>;
}
export function useWorkshop() {
  const value = useContext(WorkshopContext);
  if (!value) throw new Error("WorkshopProvider ausente.");
  return value;
}
