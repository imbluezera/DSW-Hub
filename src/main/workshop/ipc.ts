import { type BrowserWindow, dialog, ipcMain } from "electron";
import { ZodError } from "zod";
import type { Reply, WorkshopCommand, WorkshopEvent } from "../../shared/workshop";
import { requestSchemas } from "../../shared/workshop";
import { type NativeDialogs, WorkshopController } from "./controller";

export function createWorkshop(window: BrowserWindow, dataRoot: string) {
  const native: NativeDialogs = {
    async firmware() {
      const result = await dialog.showOpenDialog(window, {
        title: "Selecionar artefato — sem gravação",
        properties: ["openFile"],
        filters: [{ name: "Firmware compilado", extensions: ["bin", "hex", "elf", "uf2"] }],
      });
      return result.canceled ? null : (result.filePaths[0] ?? null);
    },
    async directory(title) {
      const result = await dialog.showOpenDialog(window, {
        title,
        properties: ["openDirectory", "createDirectory"],
      });
      return result.canceled ? null : (result.filePaths[0] ?? null);
    },
    async executable() {
      const result = await dialog.showOpenDialog(window, {
        title: "Selecionar Arduino CLI oficial",
        properties: ["openFile"],
        filters: process.platform === "win32" ? [{ name: "Arduino CLI", extensions: ["exe"] }] : undefined,
      });
      return result.canceled ? null : (result.filePaths[0] ?? null);
    },
    async save(title, name) {
      const result = await dialog.showSaveDialog(window, { title, defaultPath: name });
      return result.canceled ? null : (result.filePath ?? null);
    },
    async confirm(title, message, detail) {
      const result = await dialog.showMessageBox(window, {
        type: "warning",
        title,
        message,
        detail,
        buttons: ["Cancelar", "Confirmar"],
        defaultId: 0,
        cancelId: 0,
        noLink: true,
      });
      return result.response === 1;
    },
  };
  const emit = (event: WorkshopEvent) => {
    if (!window.isDestroyed() && !window.webContents.isDestroyed())
      window.webContents.send("dsw:workshop-event", event);
  };
  const controller = new WorkshopController(dataRoot, native, emit);
  ipcMain.removeHandler("dsw:workshop");
  ipcMain.handle("dsw:workshop", async (event, command: unknown, data: unknown): Promise<Reply<unknown>> => {
    try {
      if (
        event.sender !== window.webContents ||
        event.senderFrame !== window.webContents.mainFrame ||
        event.senderFrame.url.split("#")[0] !== window.webContents.getURL().split("#")[0]
      )
        throw new Error("Remetente IPC não autorizado.");
      if (typeof command !== "string" || !Object.hasOwn(requestSchemas, command))
        throw new Error("Operação Workshop não reconhecida.");
      const action = command as WorkshopCommand;
      // Every action is validated independently before any path, process, or port access.
      requestSchemas[action].parse(data);
      await controller.initialize();
      const value = await dispatch(controller, action, data);
      return { ok: true, value };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof ZodError
            ? `Dados inválidos: ${error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ")}`
            : error instanceof Error
              ? error.message
              : "Falha na operação do Workshop.",
      };
    }
  });
  return controller;
}
async function dispatch(
  controller: WorkshopController,
  command: WorkshopCommand,
  raw: unknown,
): Promise<unknown> {
  switch (command) {
    case "state":
      return controller.state();
    case "openProject":
      return controller.openProject();
    case "newSketch":
      return controller.newSketch(requestSchemas.newSketch.parse(raw).name);
    case "refreshFiles":
      controller.idle();
      return controller.workspace.load(controller.workspace.requireProject().root);
    case "readFile":
      return controller.workspace.read(requestSchemas.readFile.parse(raw).path);
    case "saveFile": {
      controller.idle();
      const { path, text, hash } = requestSchemas.saveFile.parse(raw);
      return controller.workspace.save(path, text, hash);
    }
    case "createFile":
      controller.idle();
      return controller.workspace.create(requestSchemas.createFile.parse(raw).path);
    case "dirty":
      controller.workspace.dirty = new Set(requestSchemas.dirty.parse(raw).paths);
      return;
    case "trust":
      return controller.trust(requestSchemas.trust.parse(raw).trusted);
    case "detectTool":
      return controller.exclusive(() => controller.toolchain.detect());
    case "selectTool":
      return controller.selectTool();
    case "updateIndexes":
      return controller.exclusive(() => controller.toolchain.updateIndexes());
    case "boards":
      return controller.exclusive(() => controller.toolchain.boards());
    case "boardDetails":
      return controller.exclusive(() =>
        controller.toolchain.boardDetails(requestSchemas.boardDetails.parse(raw).fqbn),
      );
    case "indexUrls":
      return controller.toolchain.indexUrls();
    case "setIndexUrls":
      return controller.setIndexUrls(requestSchemas.setIndexUrls.parse(raw).urls);
    case "cores":
      return controller.exclusive(() => controller.toolchain.cores(requestSchemas.cores.parse(raw).query));
    case "installCore":
      return controller.installCore(requestSchemas.installCore.parse(raw).spec);
    case "removeCore":
      return controller.removeCore(requestSchemas.removeCore.parse(raw).id);
    case "libraries":
      return controller.exclusive(() =>
        controller.toolchain.libraries(requestSchemas.libraries.parse(raw).query),
      );
    case "installLibrary":
      return controller.installLibrary(requestSchemas.installLibrary.parse(raw).spec);
    case "build":
      return controller.build(requestSchemas.build.parse(raw));
    case "cancel":
      return controller.runner.cancel();
    case "exportArtifacts":
      return controller.exclusive(() => controller.exportArtifacts());
    case "exportBuildLog":
      return controller.exportLog(false);
    case "exportPackageLog":
      return controller.exportLog(false, "packages");
    case "selectFirmware":
      return controller.selectFirmware();
    case "discovery":
      return controller.hardware.discover();
    case "serialConnect": {
      const { path, baudRate } = requestSchemas.serialConnect.parse(raw);
      return controller.serialConnect(path, baudRate);
    }
    case "serialDisconnect":
      return controller.serial.disconnect();
    case "serialSend": {
      const { text, ending } = requestSchemas.serialSend.parse(raw);
      return controller.serial.send(text, ending);
    }
    case "serialClear":
      return controller.serial.clear();
    case "exportSerialLog":
      return controller.exportLog(true);
  }
}
