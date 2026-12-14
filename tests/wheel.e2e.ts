import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";
import { emptyHardwareSnapshot } from "../src/shared/hardware";
import { emptyWheelState, wheelFields } from "../src/shared/wheel";

test("SIMULATED Wheel Standard UI: valid writes, explicit local profiles and keyboard", async () => {
  const profile = await mkdtemp(join(tmpdir(), "dsw-wheel-ui-test-"));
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
    const snapshot = emptyHardwareSnapshot();
    snapshot.revision = 1000000;
    snapshot.sources.serial = "ready";
    snapshot.interfaces = [
      {
        id: "test-cdc",
        groupId: "test",
        grouping: "unresolved",
        transport: "serial",
        category: "serial",
        connected: true,
        lastSeen: "test",
        vendorId: 0x303a,
        productId: 0x4005,
        name: "SIMULAÇÃO DE TESTE",
        path: "TEST_CDC",
      },
    ];
    const state = emptyWheelState();
    state.identity = "SIMULAÇÃO DE TESTE — Wheel Standard exp2";
    state.values = Object.fromEntries(
      wheelFields.map(([key, , min]) => [key, key.includes(".max?") ? 32767 : min]),
    );
    state.diagnostics = {
      "ffbdiag.encoder": "source=mt6701-i2c,physical=1,cpr=16384,ready=0",
      "ffbdiag.storage": "mode=volatile,persistence=unavailable",
    };
    await app.evaluate(
      ({ ipcMain, BrowserWindow }, fixture) => {
        // Only this test replaces IPC replies. The production serial service is never opened.
        const s = fixture.state;
        (globalThis as unknown as { __wheelUiFixture: typeof s }).__wheelUiFixture = s;
        let applied = 0;
        ipcMain.removeHandler("dsw:hub");
        ipcMain.handle("dsw:hub", (_event, command, data) => {
          if (command === "state") return { ok: true, value: { serialPath: null, serialRecords: [] } };
          if (command === "hardwareState" || command === "hardwareRefresh")
            return { ok: true, value: fixture.snapshot };
          if (command === "wheelConnect") {
            s.connected = true;
            s.identified = true;
          }
          if (command === "wheelDisconnect") {
            s.connected = false;
            s.identified = false;
          }
          if (command === "wheelApply") {
            Object.assign(s.values, data.values);
            applied++;
          }
          if (command === "wheelState" && s.inputAt !== null && s.inputAt > 0) s.inputAt = Date.now();
          if (command === "testApplyCount") return { ok: true, value: applied };
          return { ok: true, value: s };
        });
        BrowserWindow.getAllWindows()[0].webContents.send("dsw:hub-event", {
          type: "hardware",
          snapshot: fixture.snapshot,
        });
      },
      { state, snapshot },
    );
    await page.reload();
    await page.getByRole("link", { name: "Dispositivos", exact: true }).click();
    await page.getByLabel("CDC Wheel Standard", { exact: true }).selectOption("test-cdc");
    await page.getByRole("button", { name: "Conectar Wheel Standard", exact: true }).click();
    await expect(page.getByText(state.identity)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Centralizar na posição atual", exact: true }),
    ).toBeDisabled();
    const rotation = page.getByLabel("Rotação (°)", { exact: true });
    await rotation.fill("89");
    await page.getByRole("button", { name: "Aplicar ajustes em RAM", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Revise os limites");
    await rotation.fill("900");
    await page.getByRole("button", { name: "Aplicar ajustes em RAM", exact: true }).click();
    await expect(page.locator('.wheel-configurator > [role="status"]')).toContainText("confirmados");
    await page.getByText("Perfis locais · reaplicação explícita", { exact: true }).click();
    await page.getByLabel("Nome do perfil", { exact: true }).fill("SIMULAÇÃO · 900 graus");
    await page.getByRole("button", { name: "Salvar configuração lida", exact: true }).click();
    await rotation.fill("1000");
    await page.getByRole("button", { name: "Aplicar ajustes em RAM", exact: true }).click();
    await expect(rotation).toHaveValue("1000");
    await page.getByLabel("Perfil salvo", { exact: true }).selectOption("0");
    await page.getByRole("button", { name: "Revisar perfil", exact: true }).click();
    await expect(rotation).toHaveValue("900");
    expect((await page.evaluate(() => window.hub.wheelState(true))).values["axis.degrees"]).toBe(1000);
    await page.getByRole("button", { name: "Aplicar ajustes em RAM", exact: true }).click();
    await expect
      .poll(() => page.evaluate(async () => (await window.hub.wheelState(true)).values["axis.degrees"]))
      .toBe(900);
    await rotation.focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "360°", exact: true })).toBeFocused();
    await expect(page.getByLabel("Ângulo calculado da direção")).toHaveText("—");
    await app.evaluate(() => {
      const s = (
        globalThis as unknown as {
          __wheelUiFixture: { axes: number[]; inputAt: number; diagnostics: Record<string, string> };
        }
      ).__wheelUiFixture;
      s.axes = [16383, -32767, 0, 32767, 1000, 0, 0, 0];
      s.inputAt = Date.now();
      s.diagnostics["ffbdiag.encoder"] = "source=virtual,physical=0,cpr=65536,ready=1";
    });
    await expect(page.getByLabel("Ângulo calculado da direção")).toHaveText("225.0°");
    await expect(page.getByLabel("Valor HID Y", { exact: true })).toHaveText("-32767");
    await page.getByRole("button", { name: "Editar mínimo de Y", exact: true }).click();
    await page.getByLabel("Mínimo do eixo Y", { exact: true }).fill("-100");
    await page.getByLabel("Canal do eixo Z", { exact: true }).selectOption("6");
    expect((await page.evaluate(() => window.hub.wheelState(true))).values["apin.min?0"]).toBe(-32767);
    await page.getByRole("button", { name: "Aplicar ajustes em RAM", exact: true }).click();
    await expect
      .poll(() => page.evaluate(async () => (await window.hub.wheelState(true)).values["apin.min?0"]))
      .toBe(-100);
    expect((await page.evaluate(() => window.hub.wheelState(true))).values["dswinput.map?1"]).toBe(6);
    await app.evaluate(() => {
      const s = (globalThis as unknown as { __wheelUiFixture: { axes: number[]; inputAt: number } })
        .__wheelUiFixture;
      s.axes[0] = -16383;
    });
    await expect(page.getByLabel("Ângulo calculado da direção")).toHaveText("-225.0°");
    await app.evaluate(() => {
      (globalThis as unknown as { __wheelUiFixture: { inputAt: number } }).__wheelUiFixture.inputAt = 0;
    });
    await expect(page.getByLabel("Ângulo calculado da direção")).toHaveText("—");
    await expect(page.getByLabel("Valor HID Y", { exact: true })).toHaveText("Sem amostra");
    await app.evaluate(() => {
      const s = (globalThis as unknown as { __wheelUiFixture: { axes: number[]; inputAt: number } })
        .__wheelUiFixture;
      s.axes[0] = 16383;
      s.inputAt = Date.now();
    });
    await expect(page.getByLabel("Ângulo calculado da direção")).toHaveText("225.0°");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator(".wheel-live-art")).toHaveCSS("transform", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await mkdir("artifacts", { recursive: true });
    for (const width of [1280, 1920, 2560]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page
        .locator(".wheel-configurator")
        .screenshot({ path: `artifacts/wheel-simulated-${width}.png` });
    }
    await page.getByRole("button", { name: "Desconectar Wheel Standard", exact: true }).click();
    await page.reload();
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("dsw-hub.wheel-standard.profiles.v1") || "[]"),
    );
    expect(saved).toHaveLength(1);
    expect(saved[0].values["axis.degrees"]).toBe(900);
    expect((await page.evaluate(() => window.hub.wheelState(true))).connected).toBe(false);
  } finally {
    await app.close();
  }
});
