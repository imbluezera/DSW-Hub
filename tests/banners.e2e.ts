import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";

test("banner modes and automatic rotation", async () => {
  const profile = await mkdtemp(join(tmpdir(), "dsw-banners-"));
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
    await page.locator(".hero h2").waitFor();
    const settings = async () => {
      await page.getByRole("link", { name: "Configurações", exact: true }).first().click();
    };
    const home = async () => {
      await page.getByRole("link", { name: "Início", exact: true }).click();
    };
    await settings();
    await page.getByLabel("Modo do banner").selectOption("fixed");
    await page.getByLabel("Banner preferido").selectOption("hardware");
    await home();
    await expect(page.locator(".hero h2")).toContainText("YOUR HARDWARE.");
    await settings();
    await page.getByLabel("Modo do banner").selectOption("minimal");
    await home();
    await expect(page.locator(".hero-art")).toHaveCount(0);
    await settings();
    await page.getByLabel("Modo do banner").selectOption("random");
    await home();
    const chosen = await page.locator(".hero h2").textContent();
    await settings();
    await home();
    expect(await page.locator(".hero h2").textContent()).toBe(chosen);
    await settings();
    await page.getByLabel("Modo do banner").selectOption("rotation");
    await page.getByLabel("Intervalo de rotação").selectOption("5");
    await home();
    await page.bringToFront();
    await page.locator(".topbar").hover();
    const initial = await page.locator(".hero h2").textContent();
    await expect(page.locator(".hero h2")).not.toHaveText(initial as string, { timeout: 7000 });
  } finally {
    await app.close();
  }
});
