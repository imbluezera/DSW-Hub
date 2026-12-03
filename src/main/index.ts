import { join } from "node:path";
import { app, BrowserWindow, session } from "electron";
import { createWorkshop } from "./workshop/ipc";

let mainWindow: BrowserWindow | null = null;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1000,
    minHeight: 680,
    title: "DSW Hub",
    backgroundColor: "#101010",
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/index.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });
  const contents = mainWindow.webContents;
  const window = mainWindow;
  const workshop = createWorkshop(window, join(app.getPath("userData"), "workshop"));
  let allowClose = false;
  let confirmingClose = false;
  window.on("close", async (event) => {
    if (allowClose || (!workshop.workspace.dirty.size && !workshop.busy && !workshop.serial.path)) return;
    event.preventDefault();
    if (confirmingClose) return;
    confirmingClose = true;
    try {
      const accepted = await workshop.dialogs.confirm(
        "Fechar DSW Hub",
        "Fechar e encerrar a sessão do Workshop?",
        "Alterações não salvas serão descartadas. Processos em execução serão cancelados e a porta serial será desconectada.",
      );
      if (accepted) {
        await workshop.shutdown();
        allowClose = true;
        window.close();
      }
    } finally {
      confirmingClose = false;
    }
  });
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event) => event.preventDefault());
  contents.on("will-attach-webview", (event) => event.preventDefault());
  mainWindow.once("ready-to-show", () => mainWindow?.show());
  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL)
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  else mainWindow.loadFile(join(import.meta.dirname, "../renderer/index.html"));
}
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
