import { mkdir, mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { type ElectronApplication, _electron as electron, expect, test } from "@playwright/test";
import { defaultTheme } from "../src/renderer/themes/official";

const env = Object.fromEntries(
  Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined),
);
delete env.ELECTRON_RUN_AS_NODE;
async function launch(profile: string) {
  return electron.launch({ args: [resolve("out/main/index.js"), `--user-data-dir=${profile}`], env });
}
async function getPage(app: ElectronApplication) {
  const page = await app.firstWindow();
  await page.getByRole("heading", { name: "SUA GARAGEM. SUAS REGRAS." }).waitFor();
  return page;
}
test("desktop workflows, offline assets, safe themes, responsive layout and restart persistence", async () => {
  const profile = await mkdtemp(join(tmpdir(), "dsw-hub-e2e-"));
  let app = await launch(profile);
  try {
    const page = await getPage(app);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await mkdir("artifacts", { recursive: true });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".project-card")).toHaveCount(4);
    const security = await app.evaluate(({ BrowserWindow }) => {
      const preferences = (
        BrowserWindow.getAllWindows()[0].webContents as unknown as {
          getLastWebPreferences(): { contextIsolation: boolean; nodeIntegration: boolean; sandbox: boolean };
        }
      ).getLastWebPreferences();
      return {
        isolated: preferences.contextIsolation,
        node: preferences.nodeIntegration,
        sandbox: preferences.sandbox,
      };
    });
    expect(security).toEqual({ isolated: true, node: false, sandbox: true });
    expect(
      await page.evaluate(() => ({
        node: typeof (globalThis as Record<string, unknown>).require,
        bridge: typeof (globalThis as Record<string, unknown>).ipcRenderer,
      })),
    ).toEqual({ node: "undefined", bridge: "undefined" });
    for (const [width, height] of [
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [2560, 1440],
    ]) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        .toBe(true);
      await page.screenshot({ path: `artifacts/home-${width}.png`, fullPage: true });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    for (let i = 0; i < 4; i++) {
      await page.getByRole("button", { name: "Próximo banner" }).click();
      await expect(page.locator(".banner-controls button[aria-pressed=true]")).toHaveCount(1);
    }
    await page.getByRole("link", { name: "Theme Studio", exact: false }).click();
    await expect(page.getByRole("heading", { name: "THEME STUDIO." })).toBeVisible();
    await expect(page.locator(".theme-card")).toHaveCount(6);
    for (const name of ["Midnight", "Touge", "Amber", "Panda", "Aozora", "Akai"]) {
      const card = page
        .locator(".theme-card")
        .filter({ has: page.getByRole("heading", { name, exact: true }) });
      await card.getByRole("button", { name: /Aplicar|Ativo/ }).click();
      await expect(page.getByLabel("Tema rápido")).toHaveValue(name.toLowerCase());
    }
    await page.getByRole("button", { name: "Duplicar Akai", exact: true }).click();
    const editor = page.getByRole("region", { name: "Theme Editor" });
    await expect(editor).toBeVisible();
    await editor.getByLabel("Nome", { exact: true }).fill("Garage Test");
    await editor.getByLabel("HEX Destaque", { exact: true }).fill("#40ACF0");
    await expect(editor.locator(".theme-preview")).toHaveCSS("--accent", "#40ACF0");
    await editor.getByRole("button", { name: "Salvar e aplicar" }).click();
    await expect(page.getByLabel("Tema rápido")).toHaveValue(/custom-/);
    let custom = page
      .locator(".theme-card")
      .filter({ has: page.getByRole("heading", { name: "Garage Test", exact: true }) });
    await custom.getByRole("button", { name: "Editar" }).click();
    await editor.getByLabel("Nome", { exact: true }).fill("Unsaved");
    await editor.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(custom).toBeVisible();
    await custom.getByRole("button", { name: "Editar" }).click();
    await editor.getByLabel("Nome", { exact: true }).fill("Garage Renamed");
    await editor.getByRole("button", { name: "Salvar e aplicar" }).click();
    custom = page
      .locator(".theme-card")
      .filter({ has: page.getByRole("heading", { name: "Garage Renamed", exact: true }) });
    const exportPath = join(profile, "exported.dswtheme");
    await app.evaluate(({ session }, path) => {
      session.defaultSession.once("will-download", (_event, item) => {
        item.setSavePath(path);
      });
    }, exportPath);
    await page.getByRole("button", { name: "Exportar Garage Renamed", exact: true }).click();
    await expect
      .poll(async () => {
        try {
          return JSON.parse(await readFile(exportPath, "utf8")).name;
        } catch {
          return "";
        }
      })
      .toBe("Garage Renamed");
    const exported = JSON.parse(await readFile(exportPath, "utf8"));
    expect(exported.name).toBe("Garage Renamed");
    expect(exported.tokens.accent).toBe("#40ACF0");
    const file = page.getByLabel("Arquivo de tema");
    await file.setInputFiles({
      name: "bad.dswtheme",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ ...defaultTheme, css: "body{display:none}" })),
    });
    await expect(page.getByRole("alert")).toContainText("Tema inválido");
    await file.setInputFiles({
      name: "large.dswtheme",
      mimeType: "application/json",
      buffer: Buffer.alloc(32769),
    });
    await expect(page.getByRole("alert")).toContainText("32 KB");
    await file.setInputFiles({
      name: "valid.dswtheme",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ ...exported, name: "Imported Theme" })),
    });
    await editor.getByRole("button", { name: "Salvar e aplicar" }).click();
    await expect(page.locator(".theme-card")).toHaveCount(8);
    await page.getByRole("button", { name: "Excluir Imported Theme", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Excluir tema", exact: true }).click();
    await expect(page.locator(".theme-card")).toHaveCount(7);
    await expect(page.getByLabel("Tema rápido")).toHaveValue("akai");
    await custom.getByRole("button", { name: "Aplicar", exact: true }).click();
    await custom.getByRole("button", { name: "Editar" }).click();
    for (const [width, height] of [
      [1280, 720],
      [1440, 900],
      [2560, 1440],
    ]) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        .toBe(true);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: "artifacts/theme-studio.png", fullPage: true });
    await editor.getByRole("button", { name: "Cancelar", exact: true }).click();
    await page.getByRole("link", { name: "Configurações", exact: true }).first().click();
    await page.getByLabel("Modo do banner").selectOption("rotation");
    await page.getByLabel("Intervalo de rotação").selectOption("5");
    await page.getByLabel("Permitir animações e rotação").uncheck();
    await page.getByLabel("Sidebar recolhida").check();
    await app.close();
    app = await launch(profile);
    const restored = await getPage(app);
    await expect(restored.locator(".app-shell")).toHaveClass(/collapsed/);
    await expect(restored.getByLabel("Tema rápido")).toHaveValue(exported.id);
    await expect(restored.locator("html")).toHaveAttribute("data-motion", "false");
    await restored.getByRole("link", { name: "Configurações", exact: true }).first().click();
    await expect(restored.getByLabel("Modo do banner")).toHaveValue("rotation");
    await expect(restored.getByLabel("Permitir animações e rotação")).not.toBeChecked();
    await restored.getByLabel("Permitir animações e rotação").check();
    await restored.emulateMedia({ reducedMotion: "reduce" });
    await restored.getByRole("link", { name: "Início", exact: true }).click();
    const heading = await restored.locator(".hero h2").textContent();
    await restored.waitForTimeout(5400);
    expect(await restored.locator(".hero h2").textContent()).toBe(heading);
    for (const route of [
      "/devices",
      "/firmwares",
      "/tools",
      "/discord",
      "/github",
      "/community",
      "/projects",
      "/projects/dsw-wheel-f401",
      "/missing",
    ]) {
      await restored.evaluate((route) => {
        location.hash = route;
      }, route);
      await expect(restored.locator("h1")).toBeVisible();
      await expect
        .poll(() => restored.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        .toBe(true);
    }
    expect(errors).toEqual([]);
  } finally {
    await app.close();
  }
});
