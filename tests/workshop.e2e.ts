import { mkdir, mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";

test("Workshop real files, Monaco, trust boundary and passive hardware discovery", async () => {
  const profile = await mkdtemp(join(tmpdir(), "dsw-workshop-ui-"));
  const projects = await mkdtemp(join(tmpdir(), "dsw-workshop-projects-"));
  const env = Object.fromEntries(
    Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await electron.launch({
    args: [resolve("out/main/index.js"), `--user-data-dir=${profile}`],
    env,
  });
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.getByRole("heading", { name: "SUA GARAGEM. SUAS REGRAS." }).waitFor();
    await expect
      .poll(() => page.evaluate(async () => typeof (await window.workshop.state()).busy))
      .toBe("boolean");
    await app.evaluate(({ dialog }, parent) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [parent] });
    }, projects);
    await page.getByRole("link", { name: "Workshop", exact: true }).click();
    await page.getByRole("button", { name: "Novo sketch", exact: true }).click();
    await page.getByLabel("Nome do sketch").fill("Blink");
    await page.getByRole("dialog").getByRole("button", { name: "Criar", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Blink.ino", exact: true })).toBeVisible();
    await expect(page.locator(".monaco-editor")).toBeVisible();
    await expect(page.getByRole("button", { name: "Build", exact: true })).toBeDisabled();
    await expect(page.getByText("Modo de inspeção — execução bloqueada")).toBeVisible();
    await page.locator(".monaco-editor").click({ position: { x: 220, y: 100 } });
    await page.keyboard.press("Control+End");
    await page.keyboard.insertText("\n// UI edit — real file\n");
    await expect(page.getByRole("img", { name: "Não salvo" })).toBeVisible();
    await page.keyboard.press("Control+s");
    await expect
      .poll(async () => readFile(join(projects, "Blink", "Blink.ino"), "utf8"))
      .toContain("UI edit — real file");
    await page.getByRole("button", { name: "Criar arquivo", exact: true }).click();
    await page.getByLabel("Caminho do arquivo").fill("config.json");
    await page.getByRole("dialog").getByRole("button", { name: "Criar", exact: true }).click();
    await expect(page.getByRole("tab", { name: "config.json", exact: true })).toBeVisible();
    await page.locator(".monaco-editor").click({ position: { x: 200, y: 90 } });
    await page.keyboard.insertText('{"workshop":true}');
    await expect(page.locator(".view-lines")).toContainText('"workshop"');
    await page.getByRole("textbox", { name: "Código config.json", exact: true }).press("Control+a");
    await page.keyboard.press("Backspace");
    await expect(page.locator(".view-lines")).toHaveText("");
    await page.keyboard.insertText('{"invalid":}');
    await expect(page.locator(".view-lines")).toContainText('"invalid"');
    await expect(page.locator(".monaco-editor .squiggly-error").first()).toBeVisible();
    await page.getByRole("textbox", { name: "Código config.json", exact: true }).press("Control+a");
    await page.keyboard.press("Backspace");
    await expect(page.locator(".view-lines")).toHaveText("");
    await page.keyboard.insertText('{"workshop":true}');
    await expect(page.locator(".view-lines")).toContainText('"workshop"');
    await page.getByRole("button", { name: "Fechar config.json", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Continuar editando" }).click();
    await expect(page.getByRole("tab", { name: /config.json/ })).toBeVisible();
    await page.getByRole("button", { name: "Salvar arquivo", exact: true }).click();
    await expect
      .poll(async () => readFile(join(projects, "Blink", "config.json"), "utf8"))
      .toBe('{"workshop":true}');
    await page.getByRole("tab", { name: "Blink.ino", exact: true }).click();
    await page.getByRole("button", { name: "Buscar no código", exact: true }).click();
    await expect(page.locator(".find-widget")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Substituir no código", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Replace", exact: true })).toBeVisible();
    await page.getByRole("textbox", { name: "Find", exact: true }).fill("UI edit");
    await page.getByRole("textbox", { name: "Replace", exact: true }).fill("UI replaced");
    await page.getByRole("button", { name: "Replace All (Ctrl+Alt+Enter)", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Salvar arquivo", exact: true }).click();
    await expect
      .poll(async () => readFile(join(projects, "Blink", "Blink.ino"), "utf8"))
      .toContain("UI replaced");
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
    });
    await page.getByRole("button", { name: "Revisar e confiar" }).click();
    await expect(page.getByText("Modo de inspeção — execução bloqueada")).toBeVisible();
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
    });
    await page.getByRole("button", { name: "Revisar e confiar" }).click();
    await expect(page.getByText("Workspace confiável nesta sessão")).toBeVisible();
    await expect(page.getByRole("button", { name: "Upload", exact: true })).toBeDisabled();
    for (const theme of ["panda", "akai"]) {
      await page.getByLabel("Tema rápido").selectOption(theme);
      await expect(page.locator(".monaco-editor")).toBeVisible();
      await expect(page.locator(".monaco-editor .monaco-editor-background").first()).toHaveCSS(
        "background-color",
        theme === "panda" ? "rgb(236, 234, 227)" : "rgb(16, 16, 16)",
      );
    }
    await mkdir("artifacts", { recursive: true });
    for (const [width, height] of [
      [1280, 720],
      [1440, 900],
      [2560, 1440],
    ]) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        .toBe(true);
      await page.screenshot({ path: `artifacts/workshop-${width}.png`, fullPage: true });
    }
    await page.getByRole("link", { name: "Board Manager", exact: true }).first().click();
    await expect(page.getByRole("heading", { name: "BOARD MANAGER." })).toBeVisible();
    await page.getByRole("link", { name: "Serial Monitor", exact: true }).click();
    await page.getByRole("button", { name: "Detectar portas e dispositivos" }).click();
    await expect
      .poll(async () =>
        page.evaluate(async () => {
          const state = await window.workshop.state();
          return state.serialPath;
        }),
      )
      .toBeNull();
    await expect(page.getByRole("button", { name: "Enviar", exact: true })).toBeDisabled();
    await page.screenshot({ path: "artifacts/serial-monitor.png", fullPage: true });
    const raw = await page.evaluate(async () => ({
      keys: Object.keys(window.workshop),
      discovery: await window.workshop.discovery(),
    }));
    expect(raw.keys).not.toContain("exec");
    expect(raw.keys).not.toContain("upload");
    expect(raw.keys).not.toContain("invoke");
    console.log(
      "Passive hardware discovery:",
      JSON.stringify({
        ports: raw.discovery.ports.map((port) => port.path),
        hid: raw.discovery.devices.filter((device) => device.kind === "hid").length,
        dfu: raw.discovery.devices.filter((device) => device.kind === "dfu").length,
        warnings: raw.discovery.warnings,
      }),
    );
    expect(errors).toEqual([]);
  } finally {
    await app.close();
  }
});
