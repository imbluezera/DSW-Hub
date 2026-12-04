import { join } from "node:path";
import { app, BrowserWindow, session } from "electron";
import { createHub } from "./ipc";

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
  const hub = createHub(window);
  let allowClose = false;
  let confirmingClose = false;
  window.on("close", async (event) => {
    if (allowClose || !hub.serial.active) return;
    event.preventDefault();
    if (confirmingClose) return;
    confirmingClose = true;
    try {
      const accepted = await import("electron").then(
        async ({ dialog }) =>
          (
            await dialog.showMessageBox(window, {
              type: "question",
              message: "Fechar e desconectar a porta serial?",
              buttons: ["Cancelar", "Fechar"],
              defaultId: 0,
              cancelId: 0,
            })
          ).response === 1,
      );
      if (accepted) {
        await hub.shutdown();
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
