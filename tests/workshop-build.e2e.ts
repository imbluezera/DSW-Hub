import { cp, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";

test("opt-in full Workshop build and artifact export through validated IPC", async () => {
  test.skip(
    !process.env.DSW_TEST_CLI || !process.env.DSW_TEST_ARDUINO_DATA,
    "Requires explicitly prepared Arduino CLI/core; no download is initiated by this test.",
  );
  const cli = resolve(process.env.DSW_TEST_CLI as string);
  const prepared = resolve(process.env.DSW_TEST_ARDUINO_DATA as string);
  const profile = await mkdtemp(join(tmpdir(), "dsw-build-ui-"));
  const data = join(profile, "workshop", "arduino");
  await mkdir(data, { recursive: true });
  await cp(join(prepared, "data"), join(data, "data"), { recursive: true, dereference: true });
  await writeFile(join(data, "tool.json"), JSON.stringify({ path: cli }));
  const projects = await mkdtemp(join(tmpdir(), "dsw-build-projects-"));
  await cp(resolve("fixtures/Blink"), join(projects, "Blink"), { recursive: true });
  const exports = await mkdtemp(join(tmpdir(), "dsw-build-exports-"));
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
    await page.getByRole("heading", { name: "SUA GARAGEM. SUAS REGRAS." }).waitFor();
    await expect
      .poll(() => page.evaluate(async () => (await window.workshop.state()).tool?.version))
      .toBe("1.6.0");
    await app.evaluate(
      ({ dialog }, project) => {
        dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [project] });
        dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
      },
      join(projects, "Blink"),
    );
    await page.getByRole("link", { name: "Workshop", exact: true }).click();
    await page.getByRole("button", { name: "Abrir projeto", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Blink.ino", exact: true })).toBeVisible();
    const denied = await page.evaluate(async () => {
      try {
        await window.workshop.build("arduino:avr:uno", "release");
        return "unexpected";
      } catch (error) {
        return (error as Error).message;
      }
    });
    expect(denied).toContain("Confie");
    await page.getByRole("link", { name: "Board Manager", exact: true }).first().click();
    await page.getByRole("button", { name: "Somente instalados", exact: true }).click();
    await expect(page.getByText("arduino:avr", { exact: true })).toBeVisible();
    await page.getByLabel("Core e versão", { exact: true }).fill("arduino:avr@1.8.6");
    await page.getByRole("button", { name: "Revisar instalação", exact: true }).first().click();
    await expect.poll(() => page.evaluate(async () => (await window.workshop.state()).busy)).toBe(false);
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
    });
    await page.getByRole("button", { name: "Revisar instalação", exact: true }).first().click();
    await expect(page.getByRole("status")).toContainText("Core arduino:avr@1.8.6 instalado.", {
      timeout: 30000,
    });
    await page.getByRole("link", { name: "Workshop", exact: true }).click();
    await page.getByLabel("Placa alvo").selectOption("arduino:avr:uno");
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
    });
    await page.getByRole("button", { name: "Revisar e confiar" }).click();
    await expect(page.getByRole("button", { name: "Build", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Build", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Compilação concluída", { timeout: 30000 });
    const result = await page.evaluate(async () => (await window.workshop.state()).lastBuild);
    expect(result?.status).toBe("success");
    expect(result?.memory.find((item) => item.kind === "flash")?.used).toBe(924);
    await expect(page.getByRole("button", { name: "Upload", exact: true })).toBeDisabled();
    await app.evaluate(({ dialog }, path) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
    }, exports);
    await page.getByRole("button", { name: "Exportar artefatos", exact: true }).click();
    await expect
      .poll(async () => {
        try {
          return (
            await readFile(join(exports, `dsw-build-${result?.id}`, "Blink.ino.hex"), "utf8")
          ).startsWith(":");
        } catch {
          return false;
        }
      })
      .toBe(true);
    await page.screenshot({ path: "artifacts/workshop-real-build.png", fullPage: true });
    const logPath = join(exports, "build-export.log");
    await app.evaluate(({ dialog }, path) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: path });
    }, logPath);
    await page.getByRole("button", { name: "Exportar log do build", exact: true }).click();
    await expect
      .poll(async () => {
        try {
          return (await readFile(logPath, "utf8")).includes("Sketch uses 924 bytes");
        } catch {
          return false;
        }
      })
      .toBe(true);
    // Direct IPC payload validation still protects source paths even after trusting the workspace.
    const traversal = await page.evaluate(async () => {
      try {
        await window.workshop.readFile("../escape.cpp");
        return false;
      } catch {
        return true;
      }
    });
    expect(traversal).toBe(true);
  } finally {
    await app.close();
  }
});
