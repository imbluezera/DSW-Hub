import { contextBridge, ipcRenderer } from "electron";
import type { HubAPI, HubCommand, HubEvent, Reply } from "../shared/api";

async function request<T>(command: HubCommand, payload: unknown = {}): Promise<T> {
  const result: Reply<T> = await ipcRenderer.invoke("dsw:hub", command, payload);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}
const hub: HubAPI = {
  wheelConnect: (id) => request("wheelConnect", { id }),
  wheelDisconnect: () => request("wheelDisconnect"),
  wheelState: (slow) => request("wheelState", { slow }),
  wheelRefresh: () => request("wheelRefresh"),
  wheelApply: (values) => request("wheelApply", { values }),
  wheelCenter: () => request("wheelCenter"),
  wheelHid: (id) => request("wheelHid", { id }),
  wheelStopHid: () => request("wheelStopHid"),
  state: () => request("state"),
  hardwareState: () => request("hardwareState"),
  hardwareRefresh: () => request("hardwareRefresh"),
  copyHardwareDiagnostics: (sensitive) => request("copyHardwareDiagnostics", { sensitive }),
  serialConnect: (path, baudRate) => request("serialConnect", { path, baudRate }),
  serialDisconnect: () => request("serialDisconnect"),
  serialSend: (text, ending) => request("serialSend", { text, ending }),
  serialClear: () => request("serialClear"),
  exportSerialLog: () => request("exportSerialLog"),
  inspectArtifact: (selection) => request("inspectArtifact", selection),
  openOfficialRepository: () => request("openOfficialRepository"),
  openProjectResource: (projectId, index) => request("openProjectResource", { projectId, index }),
  onEvent: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, event: HubEvent) => callback(event);
    ipcRenderer.on("dsw:hub-event", listener);
    return () => ipcRenderer.removeListener("dsw:hub-event", listener);
  },
};
contextBridge.exposeInMainWorld("hub", hub);
