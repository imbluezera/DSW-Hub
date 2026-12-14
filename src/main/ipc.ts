import { writeFile } from "node:fs/promises";
import { type BrowserWindow, clipboard, dialog, ipcMain, shell } from "electron";
import { ZodError } from "zod";
import { projectById } from "../registry";
import { type HubCommand, type Reply, requestSchemas } from "../shared/api";
import { hardwareDiagnostics } from "../shared/hardware";
import { HubController } from "./hub";
export function createHub(window: BrowserWindow) {
  const controller = new HubController(
    (event) => {
      if (!window.isDestroyed() && !window.webContents.isDestroyed())
        window.webContents.send("dsw:hub-event", event);
    },
    async (title, detail) => {
      const result = await dialog.showMessageBox(window, {
        type: "warning",
        title,
        message: title,
        detail,
        buttons: ["Cancelar", "Confirmar"],
        defaultId: 0,
        cancelId: 0,
        noLink: true,
      });
      return result.response === 1;
    },
  );
  ipcMain.removeHandler("dsw:hub");
  ipcMain.handle("dsw:hub", async (event, command: unknown, data: unknown): Promise<Reply<unknown>> => {
    try {
      if (
        event.sender !== window.webContents ||
        event.senderFrame !== window.webContents.mainFrame ||
        event.senderFrame.url.split("#")[0] !== window.webContents.getURL().split("#")[0]
      )
        throw new Error("Remetente IPC não autorizado.");
      if (typeof command !== "string" || !Object.hasOwn(requestSchemas, command))
        throw new Error("Operação não disponível.");
      const action = command as HubCommand;
      requestSchemas[action].parse(data);
      switch (action) {
        case "wheelConnect": {
          const { id } = requestSchemas.wheelConnect.parse(data);
          const accepted = await dialog.showMessageBox(window, {
            type: "warning",
            title: "Conectar Wheel Standard",
            message: "Abrir CDC e identificar firmware?",
            detail:
              "A abertura pode reiniciar a placa por DTR/RTS. A porta ficará reservada ao configurador. Serão consultadas identidade, configurações e diagnóstico. Ajustes só serão enviados por ação explícita; nenhum comando de habilitação de motor será enviado.",
            buttons: ["Cancelar", "Conectar"],
            defaultId: 0,
            cancelId: 0,
            noLink: true,
          });
          if (accepted.response === 1) await controller.wheel.connect(id);
          return { ok: true, value: controller.wheel.state };
        }
        case "wheelDisconnect":
          return { ok: true, value: await controller.wheel.disconnect() };
        case "wheelState":
          return { ok: true, value: await controller.wheel.poll(requestSchemas.wheelState.parse(data).slow) };
        case "wheelRefresh":
          return { ok: true, value: await controller.wheel.refresh() };
        case "wheelStopHid":
          return { ok: true, value: await controller.wheel.stopHid() };
        case "wheelApply":
          return {
            ok: true,
            value: await controller.wheel.apply(requestSchemas.wheelApply.parse(data).values),
          };
        case "wheelCenter":
          return { ok: true, value: await controller.wheel.center() };
        case "wheelHid": {
          const accepted = await dialog.showMessageBox(window, {
            type: "question",
            title: "Ler interface HID",
            message: "Confirmar a interface HID selecionada?",
            detail:
              "A seleção HID é manual. Descritores compartilhados e a porta CDC não garantem que sejam o mesmo aparelho. Confirme qual controle deseja ler. Somente reports de entrada serão lidos; nenhum efeito ou feature report será enviado.",
            buttons: ["Cancelar", "Iniciar leitura"],
            defaultId: 0,
            cancelId: 0,
            noLink: true,
          });
          if (accepted.response !== 1) return { ok: true, value: controller.wheel.state };
          return { ok: true, value: await controller.wheel.startHid(requestSchemas.wheelHid.parse(data).id) };
        }
        case "state":
          return { ok: true, value: controller.state() };
        case "hardwareState":
          return { ok: true, value: controller.hardware.snapshot };
        case "hardwareRefresh":
          return { ok: true, value: await controller.hardware.refresh() };
        case "copyHardwareDiagnostics":
          clipboard.writeText(
            hardwareDiagnostics(
              controller.hardware.snapshot,
              requestSchemas.copyHardwareDiagnostics.parse(data).sensitive,
            ),
          );
          return { ok: true, value: undefined };
        case "serialConnect": {
          const value = requestSchemas.serialConnect.parse(data);
          return { ok: true, value: await controller.connect(value.path, value.baudRate) };
        }
        case "serialDisconnect":
          if (controller.wheel.active) throw new Error("Desconecte pelo configurador Wheel Standard.");
          await controller.serial.disconnect();
          return { ok: true, value: undefined };
        case "serialSend": {
          const value = requestSchemas.serialSend.parse(data);
          await controller.serial.send(value.text, value.ending);
          return { ok: true, value: undefined };
        }
        case "serialClear":
          controller.serial.clear();
          return { ok: true, value: undefined };
        case "exportSerialLog": {
          const result = await dialog.showSaveDialog(window, {
            title: "Exportar log serial",
            defaultPath: "dsw-serial.log",
          });
          if (result.canceled || !result.filePath) return { ok: true, value: null };
          await writeFile(result.filePath, controller.serial.log(), "utf8");
          return { ok: true, value: result.filePath };
        }
        case "inspectArtifact":
          return {
            ok: true,
            value: await controller.firmware.inspect(
              requestSchemas.inspectArtifact.parse(data),
              async (format) => {
                const result = await dialog.showOpenDialog(window, {
                  title: "Conferir arquivo de firmware",
                  properties: ["openFile"],
                  filters: [{ name: "Firmware", extensions: [format] }],
                });
                return result.canceled ? null : (result.filePaths[0] ?? null);
              },
            ),
          };
        case "openOfficialRepository":
          await shell.openExternal("https://github.com/imbluezera/DSW-Hub");
          return { ok: true, value: undefined };
        case "openProjectResource": {
          const selection = requestSchemas.openProjectResource.parse(data);
          const project = projectById(selection.projectId);
          const url =
            selection.index === -1 ? project?.repository : project?.documentation[selection.index]?.url;
          if (!url) throw new Error("Recurso não disponível no catálogo.");
          await shell.openExternal(url);
          return { ok: true, value: undefined };
        }
      }
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof ZodError
            ? "Dados inválidos para esta operação."
            : error instanceof Error
              ? error.message
              : "Falha na operação.",
      };
    }
  });
  controller.start();
  window.once("closed", () => controller.hardware.stop());
  return controller;
}
