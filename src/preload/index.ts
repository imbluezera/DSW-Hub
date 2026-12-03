import { contextBridge, ipcRenderer } from "electron";
import type { Reply, WorkshopAPI, WorkshopCommand, WorkshopEvent } from "../shared/workshop";

// This helper stays private. Only named domain operations cross the bridge.
async function request<T>(command: WorkshopCommand, payload: unknown = {}): Promise<T> {
  const result: Reply<T> = await ipcRenderer.invoke("dsw:workshop", command, payload);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}
const workshop: WorkshopAPI = {
  state: () => request("state"),
  openProject: () => request("openProject"),
  newSketch: (name) => request("newSketch", { name }),
  refreshFiles: () => request("refreshFiles"),
  readFile: (path) => request("readFile", { path }),
  saveFile: (path, text, hash) => request("saveFile", { path, text, hash }),
  createFile: (path) => request("createFile", { path }),
  dirty: (paths) => request("dirty", { paths }),
  trust: (trusted) => request("trust", { trusted }),
  detectTool: () => request("detectTool"),
  selectTool: () => request("selectTool"),
  updateIndexes: () => request("updateIndexes"),
  boards: () => request("boards"),
  boardDetails: (fqbn) => request("boardDetails", { fqbn }),
  indexUrls: () => request("indexUrls"),
  setIndexUrls: (urls) => request("setIndexUrls", { urls }),
  cores: (query) => request("cores", { query }),
  installCore: (spec) => request("installCore", { spec }),
  removeCore: (id) => request("removeCore", { id }),
  libraries: (query) => request("libraries", { query }),
  installLibrary: (spec) => request("installLibrary", { spec }),
  build: (fqbn, configuration) => request("build", { fqbn, configuration }),
  cancel: () => request("cancel"),
  exportArtifacts: () => request("exportArtifacts"),
  exportBuildLog: () => request("exportBuildLog"),
  exportPackageLog: () => request("exportPackageLog"),
  selectFirmware: () => request("selectFirmware"),
  discovery: () => request("discovery"),
  serialConnect: (path, baudRate) => request("serialConnect", { path, baudRate }),
  serialDisconnect: () => request("serialDisconnect"),
  serialSend: (text, ending) => request("serialSend", { text, ending }),
  serialClear: () => request("serialClear"),
  exportSerialLog: () => request("exportSerialLog"),
  onEvent: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, event: WorkshopEvent) => callback(event);
    ipcRenderer.on("dsw:workshop-event", listener);
    return () => ipcRenderer.removeListener("dsw:workshop-event", listener);
  },
};
contextBridge.exposeInMainWorld("workshop", workshop);
