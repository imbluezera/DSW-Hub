import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";

const env = Object.fromEntries(
  Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined),
);
delete env.ELECTRON_RUN_AS_NODE;
test("community direction, real passive hardware, shared selection and blocked flashing", async () => {
  const profile = await mkdtemp(join(tmpdir(), "dsw-community-"));
  const app = await electron.launch({
    args: [resolve("out/main/index.js"), `--user-data-dir=${profile}`],
    env,
  });
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.getByRole("heading", { name: "SUA GARAGEM. SUAS REGRAS." }).waitFor();
    await expect(page.getByRole("link", { name: "Workshop", exact: true })).toHaveCount(0);
    await expect(page.getByText("DEVELOPMENT", { exact: true })).toHaveCount(0);
    const api = await page.evaluate(() => ({
      legacy: typeof (window as unknown as Record<string, unknown>).workshop,
      names: Object.keys(window.hub),
      secure: isSecureContext,
    }));
    expect(api.legacy).toBe("undefined");
    for (const name of ["build", "exec", "readFile", "installCore", "upload", "invoke"])
      expect(api.names).not.toContain(name);
    await page.getByRole("link", { name: "Projetos DIY", exact: true }).click();
    await expect(page.locator(".project-card")).toHaveCount(4);
    await page.getByRole("link", { name: /DSW Wheel F401/ }).click();
    await expect(page.getByText("Integração ainda não implementada.", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "PINAGEM", exact: true })).toHaveCount(0);
    await page.getByRole("link", { name: "Firmwares", exact: true }).click();
    await page.getByLabel("Projeto de firmware").selectOption("dsw-wheel-f401");
    await expect(page.getByRole("button", { name: /Gravar firmware/ })).toBeDisabled();
    await expect(page.getByText("AINDA SEM FIRMWARE PUBLICADO.", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Dispositivos", exact: true }).click();
    await page.getByRole("button", { name: "Atualizar dispositivos", exact: true }).click();
    const snapshot = await page.evaluate(() => window.hub.hardwareState());
    console.log(
      "Actual passive discovery (interfaces only):",
      JSON.stringify({
        sources: snapshot.sources,
        game: snapshot.interfaces.filter((item) => item.category === "game" && item.connected).length,
        serial: snapshot.interfaces.filter((item) => item.category === "serial" && item.connected).length,
        dfu: snapshot.interfaces.filter((item) => item.category === "dfu" && item.connected).length,
      }),
    );
    await expect(page.getByText("Monitoramento em desenvolvimento", { exact: true })).toHaveCount(0);
    const serial = snapshot.interfaces.find((item) => item.category === "serial" && item.connected);
    if (serial) {
      await page.getByRole("link", { name: `Usar ${serial.path} no Serial Monitor`, exact: true }).click();
      await expect(page.getByLabel("Porta serial", { exact: true })).toHaveValue(serial.id);
      await expect(page.getByRole("button", { name: "Enviar", exact: true })).toBeDisabled();
      expect((await page.evaluate(() => window.hub.state())).serialPath).toBeNull();
      // Cancel the native reset warning; no physical port is opened.
      await app.evaluate(({ dialog }) => {
        dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
      });
      await page.getByRole("button", { name: "Conectar", exact: true }).click();
      expect((await page.evaluate(() => window.hub.state())).serialPath).toBeNull();
      await page.getByRole("link", { name: "Início", exact: true }).click();
      await page.getByRole("link", { name: "Ferramentas", exact: true }).click();
      await expect(page.getByLabel("Porta serial", { exact: true })).toHaveValue(serial.id);
    }
    await mkdir("artifacts", { recursive: true });
    for (const route of [
      "/devices",
      "/projects",
      "/projects/dsw-wheel-f401",
      "/firmwares/dsw-wheel-f401",
      "/tools",
      "/workshop",
      "/boards",
    ]) {
      await page.evaluate((route) => {
        location.hash = route;
      }, route);
      await expect(page.locator("h1")).toBeVisible();
      for (const width of [1280, 1440, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
    }
    await page.evaluate(() => {
      location.hash = "/devices";
    });
    await page.getByLabel("Filtrar interfaces").selectOption("game");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: "artifacts/device-center.png", fullPage: true });
    await page.evaluate(() => {
      location.hash = "/firmwares/dsw-wheel-f401";
    });
    await page.screenshot({ path: "artifacts/firmware-foundation.png", fullPage: true });
    expect(errors).toEqual([]);
  } finally {
    await app.close();
  }
});

test("SIMULATED Gamepad API input fixture: axes/buttons, disconnect and no haptic calls", async () => {
  const profile = await mkdtemp(join(tmpdir(), "dsw-gamepad-test-"));
  const app = await electron.launch({
    args: [resolve("out/main/index.js"), `--user-data-dir=${profile}`],
    env,
  });
  try {
    const page = await app.firstWindow();
    await page.addInitScript(() => {
      const state = { connected: true, axis: 0.25, button: false, haptics: 0 };
      Object.assign(window, { __gamepadTestFixture: state });
      Object.defineProperty(navigator, "getGamepads", {
        configurable: true,
        value: () =>
          state.connected
            ? [
                {
                  index: 0,
                  id: "SIMULAÇÃO DE TESTE — NÃO É HARDWARE REAL",
                  connected: true,
                  mapping: "",
                  timestamp: performance.now(),
                  axes: [state.axis],
                  buttons: [{ value: state.button ? 1 : 0, pressed: state.button, touched: state.button }],
                  vibrationActuator: {
                    playEffect: () => {
                      state.haptics++;
                      throw new Error("Forbidden output");
                    },
                  },
                },
              ]
            : [],
      });
    });
    await page.reload();
    await page.getByRole("heading", { name: "SUA GARAGEM. SUAS REGRAS." }).waitFor();
    await page.getByRole("link", { name: "Dispositivos", exact: true }).click();
    await page.bringToFront();
    await page.getByRole("button", { name: "Iniciar leitura de entradas" }).click();
    const selector = page.getByLabel("Controlador para leitura");
    await expect(selector).toBeVisible();
    await selector.selectOption({ label: "SIMULAÇÃO DE TESTE — NÃO É HARDWARE REAL" });
    await expect(page.locator(".axis-readout output")).toHaveText("0.25000");
    await page.evaluate(() => {
      const fixture = (window as unknown as { __gamepadTestFixture: { axis: number; button: boolean } })
        .__gamepadTestFixture;
      fixture.axis = -0.75;
      fixture.button = true;
    });
    await expect(page.locator(".axis-readout output")).toHaveText("-0.75000");
    await expect(page.locator(".controller-buttons .pressed")).toHaveCount(1);
    await expect(page.getByText(/não exposto separadamente/)).toBeVisible();
    await page.evaluate(() => {
      (window as unknown as { __gamepadTestFixture: { connected: boolean } }).__gamepadTestFixture.connected =
        false;
    });
    await expect(page.getByText(/Controle selecionado desconectado/)).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __gamepadTestFixture: { haptics: number } }).__gamepadTestFixture.haptics,
      ),
    ).toBe(0);
    await page.getByRole("button", { name: "Encerrar leitura" }).click();
  } finally {
    await app.close();
  }
});
