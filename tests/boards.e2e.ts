import { cp, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";

function environment() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}
test("empty boards, confirmed index URL CRUD and persistent isolated configuration", async () => {
  const profile = await mkdtemp(join(tmpdir(), "dsw-boards-"));
  let app = await electron.launch({
    args: [resolve("out/main/index.js"), `--user-data-dir=${profile}`],
    env: environment(),
  });
  try {
    let page = await app.firstWindow();
    await page.getByRole("heading", { name: "SUA GARAGEM. SUAS REGRAS." }).waitFor();
    const tool = await page.evaluate(async () => (await window.workshop.state()).tool);
    test.skip(!tool, "Requires a detected Arduino CLI, no core download is performed.");
    await page.getByRole("link", { name: "Workshop", exact: true }).click();
    await expect(page.getByText("Nenhuma controladora instalada.", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Abrir Board Manager", exact: false }).click();
    await expect(page.getByRole("button", { name: "Adicionar STM32duino" })).toBeEnabled();
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
    });
    await page.getByRole("button", { name: "Adicionar STM32duino" }).click();
    await page.getByRole("button", { name: "Revisar e salvar fontes" }).click();
    await expect.poll(() => page.evaluate(() => window.workshop.indexUrls())).toEqual([]);
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
    });
    await page.getByRole("button", { name: "Revisar e salvar fontes" }).click();
    await expect(page.getByRole("status")).toContainText("Fontes salvas");
    await page.getByRole("button", { name: "Adicionar ESP32" }).click();
    await page.getByRole("button", { name: "Adicionar URL personalizada" }).click();
    await page.getByLabel("URL do índice 3").fill("http://example.com/index.json");
    await page.getByRole("button", { name: "Revisar e salvar fontes" }).click();
    await expect(page.getByRole("alert")).toContainText("HTTPS");
    await page.getByLabel("URL do índice 3").fill("https://example.com/package_test_index.json");
    await page.getByRole("button", { name: "Revisar e salvar fontes" }).click();
    await expect.poll(() => page.evaluate(async () => (await window.workshop.indexUrls()).length)).toBe(3);
    await page.getByRole("button", { name: "Remover URL 3", exact: true }).click();
    await page.getByLabel("URL do índice 2").fill("https://example.com/package_edited_index.json");
    await page.getByRole("button", { name: "Revisar e salvar fontes" }).click();
    await expect
      .poll(() => page.evaluate(() => window.workshop.indexUrls()))
      .toEqual([
        "https://github.com/stm32duino/BoardManagerFiles/raw/main/package_stmicroelectronics_index.json",
        "https://example.com/package_edited_index.json",
      ]);
    await page.evaluate(() => window.workshop.detectTool());
    expect(
      JSON.parse(await readFile(join(profile, "workshop/arduino/arduino-cli.yaml"), "utf8")).board_manager
        .additional_urls,
    ).toHaveLength(2);
    for (const width of [1280, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `artifacts/board-manager-${width}.png`, fullPage: true });
    }
    await app.close();
    app = await electron.launch({
      args: [resolve("out/main/index.js"), `--user-data-dir=${profile}`],
      env: environment(),
    });
    page = await app.firstWindow();
    await page.getByRole("heading", { name: "SUA GARAGEM. SUAS REGRAS." }).waitFor();
    expect(await page.evaluate(async () => (await window.workshop.indexUrls()).length)).toBe(2);
    await page.getByRole("link", { name: "Workshop", exact: true }).click();
    await expect(page.getByRole("log", { name: "Console de compilação" })).not.toContainText('"platforms"');
  } finally {
    await app.close();
  }
});

test("opt-in STM32 package reinstall refreshes boards and exposes real BlackPill, USB and upload options", async () => {
  test.skip(
    !process.env.DSW_TEST_STM32_DATA || !process.env.DSW_TEST_CLI,
    "Requires explicitly prepared STM32 core; no toolchain download.",
  );
  test.setTimeout(180000);
  // Short isolated profile: Windows GCC expands multilib paths before opening headers.
  const profile = await mkdtemp(join(process.env.LOCALAPPDATA ?? tmpdir(), "b-"));
  const prepared = resolve(process.env.DSW_TEST_STM32_DATA as string);
  const workshop = join(profile, "workshop");
  const config = join(workshop, "arduino");
  await mkdir(config, { recursive: true });
  // A private copy avoids touching the prepared toolchain or depending on CLI junction handling.
  await cp(join(prepared, "data"), join(workshop, "d"), { recursive: true, dereference: true });
  await writeFile(
    join(config, "tool.json"),
    JSON.stringify({ path: resolve(process.env.DSW_TEST_CLI as string) }),
  );
  const original = JSON.parse(await readFile(join(prepared, "arduino-cli.yaml"), "utf8"));
  await writeFile(
    join(config, "arduino-cli.yaml"),
    JSON.stringify({ board_manager: original.board_manager }),
  );
  const app = await electron.launch({
    args: [resolve("out/main/index.js"), `--user-data-dir=${profile}`],
    env: environment(),
  });
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.getByRole("heading", { name: "SUA GARAGEM. SUAS REGRAS." }).waitFor();
    await page.evaluate(() => window.workshop.state());
    await page.getByRole("link", { name: "Board Manager", exact: true }).click();
    await page.getByLabel("Pesquisar cores").fill("STM32");
    await page.getByRole("button", { name: "Consultar", exact: true }).first().click();
    const row = page
      .getByRole("row")
      .filter({ has: page.getByText("STMicroelectronics:stm32", { exact: true }) });
    await expect(row).toBeVisible();
    const installed = (await row.locator("td").nth(1).textContent())?.trim() as string;
    await row.getByLabel("Versão de STMicroelectronics:stm32").selectOption(installed);
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
    });
    await row.getByRole("button", { name: "Remover", exact: true }).click();
    await expect(row).toBeVisible();
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
    });
    await row.getByRole("button", { name: "Reinstalar", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(
      `Core STMicroelectronics:stm32@${installed} instalado.`,
    );
    await expect(page.getByRole("log", { name: "Console de pacotes" })).not.toContainText('"platforms"');
    await page.getByRole("link", { name: "Workshop", exact: true }).click();
    // Event-driven refresh populated the provider even though Workshop was not previously opened.
    await page.getByLabel("Placa alvo").selectOption({ label: "Generic STM32F4 series" });
    await page.getByLabel("Board part number", { exact: true }).selectOption({ label: "BlackPill F401CC" });
    await expect(page.getByLabel("FQBN", { exact: true })).toHaveValue(/pnum=BLACKPILL_F401CC/);
    const usb = page.getByLabel("USB support (if available)", { exact: true });
    const cdc = await usb.locator("option").evaluateAll((options) =>
      options
        .map((option) => ({
          value: (option as HTMLOptionElement).value,
          label: (option as HTMLOptionElement).label,
        }))
        .find((option) => option.label.includes("CDC (generic")),
    );
    expect(cdc).toBeDefined();
    await usb.selectOption(cdc?.value as string);
    await expect(page.getByLabel("FQBN", { exact: true })).toHaveValue(new RegExp(`usb=${cdc?.value}`));
    await expect(page.getByLabel("Upload method", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Upload", exact: true })).toBeDisabled();
    await app.evaluate(({ dialog }, project) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [project] });
    }, resolve("fixtures/Blink"));
    await page.getByRole("button", { name: "Abrir projeto", exact: true }).click();
    await page.getByRole("button", { name: "Revisar e confiar" }).click();
    await page.getByRole("button", { name: "Build", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Compilação concluída", { timeout: 90000 });
    const built = await page.evaluate(async () => (await window.workshop.state()).lastBuild);
    expect(built?.status).toBe("success");
    expect(built?.fqbn).toContain(`usb=${cdc?.value}`);
    expect(built?.artifacts.some((artifact) => artifact.name.endsWith(".elf"))).toBe(true);
    await expect(page.getByRole("log", { name: "Console de compilação" })).not.toContainText(
      '"config_options"',
    );
    for (const width of [1280, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `artifacts/stm32-options-${width}.png`, fullPage: true });
    }
    expect(errors).toEqual([]);
  } finally {
    await app.close();
  }
});
