import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";

// Explicitly opt-in. Requires fresh session consent for opening CDC/reset risk.
test("PHYSICAL opt-in Wheel Standard CDC/HID read only", async () => {
  test.skip(process.env.DSW_WHEEL_READ_ONLY !== "1", "Physical CDC opening requires session authorization.");
  const profile = await mkdtemp(join(tmpdir(), "dsw-wheel-physical-"));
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
    await page.getByRole("link", { name: "Dispositivos", exact: true }).click();
    await page.getByRole("button", { name: "Atualizar dispositivos", exact: true }).click();
    const snapshot = await page.evaluate(() => window.hub.hardwareState());
    const ports = snapshot.interfaces.filter(
      (i) => i.connected && i.transport === "serial" && i.vendorId === 0x303a && i.productId === 0x4005,
    );
    expect(ports).toHaveLength(1);
    await page.getByLabel("CDC Wheel Standard", { exact: true }).selectOption(ports[0].id);
    // Approval is supplied only by the opt-in session authorization above.
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
    });
    await page.getByRole("button", { name: "Conectar Wheel Standard", exact: true }).click();
    await expect(page.getByText("Firmware identificado", { exact: true })).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole("button", { name: "Reler configuração", exact: true })).toBeEnabled();
    await expect
      .poll(async () => {
        const s = await page.evaluate(() => window.hub.wheelState(true));
        if (s.error) throw new Error(s.error);
        return s.connected && !s.busy && Object.keys(s.values).length > 40;
      })
      .toBe(true);
    const hid = snapshot.interfaces.filter(
      (i) =>
        i.connected &&
        i.transport === "hid" &&
        i.category === "game" &&
        i.vendorId === 0x303a &&
        i.productId === 0x4005,
    );
    expect(hid).toHaveLength(1);
    await page.getByLabel("HID Wheel Standard", { exact: true }).selectOption(hid[0].id);
    await page.getByRole("button", { name: "Iniciar HID Standard", exact: true }).click();
    await expect(page.locator(".wheel-axes output")).toHaveCount(8);
    await expect(page.locator(".wheel-buttons span")).toHaveCount(64);
    const state = await page.evaluate(() => window.hub.wheelState(true));
    expect(state.identity).toContain("0.4.0-exp2");
    expect(state.values["axis.degrees"]).toBeGreaterThanOrEqual(90);
    expect(state.diagnostics["ffbdiag.storage"]).toContain("persistence=unavailable");
    expect(state.diagnostics["ffbdiag.mode"]).toBe("numeric-only-disabled");
    expect(state.inputAt).not.toBeNull();
    expect(state.error).toBe("");
    const records = (await page.evaluate(() => window.hub.state())).serialRecords;
    const tx = records.filter((r) => r.direction === "tx").map((r) => r.text.trim());
    expect(
      tx.every(
        (c) =>
          c.includes("?") &&
          !c.includes("=") &&
          !c.includes("zeroenc") &&
          !c.includes("save") &&
          !c.includes("autocal"),
      ),
    ).toBe(true);
    console.log(
      "Physical read-only evidence:",
      JSON.stringify({
        identity: state.identity,
        settingsRead: Object.keys(state.values).length,
        cdcCommands: tx.length,
        axes: state.axes.length,
        buttons: state.buttons.length,
        encoder: state.diagnostics["ffbdiag.encoder"],
        storage: state.diagnostics["ffbdiag.storage"],
        outputReports: 0,
        featureReports: 0,
      }),
    );
    await mkdir("artifacts", { recursive: true });
    for (const width of [1280, 1920, 2560]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.locator(".wheel-configurator").screenshot({ path: `artifacts/wheel-physical-${width}.png` });
    }
    await page.getByRole("button", { name: "Desconectar Wheel Standard", exact: true }).click();
    await expect(page.getByText("Aguardando identificação CDC", { exact: true })).toBeVisible();
    expect((await page.evaluate(() => window.hub.state())).serialPath).toBeNull();
  } catch (error) {
    const page = await app.firstWindow();
    const evidence = await page.evaluate(async () => {
      const s = await window.hub.wheelState(true);
      const records = (await window.hub.state()).serialRecords;
      return {
        error: s.error,
        connected: s.connected,
        busy: s.busy,
        count: Object.keys(s.values).length,
        lastCommands: records
          .filter((r) => r.direction === "tx")
          .slice(-5)
          .map((r) => r.text),
      };
    });
    console.log("Read-only failure context:", JSON.stringify(evidence));
    throw error;
  } finally {
    // Close via the named operation so shutdown does not depend on a confirmation dialog.
    const page = await app.firstWindow();
    await page.evaluate(() => window.hub.wheelDisconnect()).catch(() => {});
    await app.close();
  }
});
