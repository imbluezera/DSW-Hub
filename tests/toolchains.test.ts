import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import stm32 from "../fixtures/metadata/stm32-board-details.json";
import { WorkshopController } from "../src/main/workshop/controller";
import { ProcessRunner } from "../src/main/workshop/process-runner";
import { ArduinoToolchain, parseBoardDetails, parseCores } from "../src/main/workshop/toolchains";
import {
  configuredFqbn,
  indexUrlsSchema,
  requestSchemas,
  suggestedBoardIndexes,
  type WorkshopEvent,
} from "../src/shared/workshop";

describe("Board Manager configuration and metadata", () => {
  it.each([
    "http://example.com/index.json",
    "file:///index.json",
    "https://user:password@example.com/index.json",
    "https://example.com/index.json#fragment",
    "https://example.com/a b.json",
    "javascript:alert(1)",
  ])("rejects unsafe index URL %s", (url) => {
    expect(indexUrlsSchema.safeParse([url]).success).toBe(false);
  });
  it("rejects duplicates, too many sources and arbitrary IPC fields", () => {
    const url = suggestedBoardIndexes[0].url;
    expect(indexUrlsSchema.safeParse([url, url]).success).toBe(false);
    expect(
      indexUrlsSchema.safeParse(Array.from({ length: 21 }, (_, n) => `https://example.com/${n}.json`))
        .success,
    ).toBe(false);
    expect(requestSchemas.setIndexUrls.safeParse({ urls: [url], command: "cmd.exe" }).success).toBe(false);
    expect(requestSchemas.removeCore.safeParse({ id: "STMicroelectronics:stm32;cmd" }).success).toBe(false);
  });
  it("persists URLs through initialization and migrates existing packages without erasing them", async () => {
    const parent = await mkdtemp(join(tmpdir(), "dsw-tool-config-"));
    const root = join(parent, "arduino");
    const packages = join(parent, "d");
    const original = new ArduinoToolchain(root, new ProcessRunner(() => {}));
    await original.initialize();
    await original.setIndexUrls(suggestedBoardIndexes.map((source) => source.url));
    await writeFile(join(root, "data", "preserved.txt"), "existing package marker");
    const migrated = new ArduinoToolchain(root, original.runner, packages);
    await migrated.initialize();
    await migrated.initialize();
    expect(await migrated.indexUrls()).toEqual(suggestedBoardIndexes.map((source) => source.url));
    expect(await readFile(join(packages, "preserved.txt"), "utf8")).toBe("existing package marker");
    expect(JSON.parse(await readFile(migrated.configPath, "utf8")).directories.data).toBe(packages);
    await writeFile(migrated.configPath, "invalid configuration");
    await expect(migrated.initialize()).rejects.toThrow("não foi sobrescrito");
    expect(await readFile(migrated.configPath, "utf8")).toBe("invalid configuration");
  });
  it("does not merge two existing package directories", async () => {
    const parent = await mkdtemp(join(tmpdir(), "dsw-tool-conflict-"));
    await mkdir(join(parent, "arduino", "data"), { recursive: true });
    await mkdir(join(parent, "d"));
    await writeFile(join(parent, "arduino", "data", "keep.txt"), "keep");
    const toolchain = new ArduinoToolchain(
      join(parent, "arduino"),
      new ProcessRunner(() => {}),
      join(parent, "d"),
    );
    await expect(toolchain.initialize()).rejects.toThrow("duas pastas");
    expect(await readFile(join(parent, "arduino", "data", "keep.txt"), "utf8")).toBe("keep");
  });
  it("merges installed and available releases, preserves numeric version order and CLI search matches", () => {
    const installed = {
      platforms: [
        { id: "vendor:arm", installed_version: "1.9.0", releases: { "1.9.0": { name: "ARM Boards" } } },
      ],
    };
    const found = {
      platforms: [
        {
          id: "vendor:arm",
          latest_version: "1.10.0",
          releases: { "1.9.0": { name: "ARM Boards" }, "1.10.0": { name: "ARM Boards" } },
        },
      ],
    };
    expect(parseCores(installed, found, "ARM")[0]).toMatchObject({
      installed: "1.9.0",
      latest: "1.10.0",
      versions: ["1.10.0", "1.9.0"],
    });
    expect(parseCores({}, found, "matching board name")[0].installed).toBe("");
    expect(parseCores({}, {}, "")).toEqual([]);
  });
  it("uses recorded STM32 3.1.0 options to compose BlackPill F401CC without inventing values", () => {
    const details = parseBoardDetails(stm32, stm32.fqbn);
    const part = details.options.find((option) => option.label === "Board part number");
    const blackpill = part?.values.find((value) => value.label === "BlackPill F401CC");
    const fqbn = configuredFqbn(details, { [part?.id as string]: blackpill?.value as string });
    expect(fqbn).toContain("pnum=BLACKPILL_F401CC");
    expect(details.options.some((option) => option.label === "USB support (if available)")).toBe(true);
    expect(details.options.some((option) => option.label === "Upload method")).toBe(true);
    expect(() => configuredFqbn(details, { [part?.id as string]: "invented" })).toThrow();
  });
  it("requires confirmation before changing sources or removing cores and emits board invalidation", async () => {
    const root = await mkdtemp(join(tmpdir(), "dsw-tool-consent-"));
    const events: WorkshopEvent[] = [];
    const confirm = vi.fn().mockResolvedValue(false);
    const controller = new WorkshopController(
      root,
      {
        confirm,
        directory: async () => null,
        executable: async () => null,
        firmware: async () => null,
        save: async () => null,
      },
      (event) => events.push(event),
    );
    const remove = vi.spyOn(controller.toolchain, "removeCore").mockResolvedValue();
    expect(await controller.setIndexUrls([suggestedBoardIndexes[0].url])).toBe(false);
    expect(await controller.toolchain.indexUrls()).toEqual([]);
    expect(await controller.removeCore("STMicroelectronics:stm32")).toBe(false);
    expect(remove).not.toHaveBeenCalled();
    confirm.mockResolvedValue(true);
    expect(await controller.setIndexUrls([suggestedBoardIndexes[0].url])).toBe(true);
    expect(await controller.removeCore("STMicroelectronics:stm32")).toBe(true);
    expect(events).toContainEqual({ type: "boards-changed" });
  });
  it("keeps JSON query stdout internal and rejects truncated JSON", async () => {
    const events: WorkshopEvent[] = [];
    const runner = new ProcessRunner((event) => events.push(event));
    const result = await runner.run(
      process.execPath,
      ["-e", "process.stdout.write(JSON.stringify({platforms:[]}))"],
      { cwd: process.cwd(), quiet: true, channel: "packages" },
    );
    expect(JSON.parse(result.stdout)).toEqual({ platforms: [] });
    expect(events).toHaveLength(0);
    const toolchain = new ArduinoToolchain(process.cwd(), runner);
    vi.spyOn(toolchain, "run").mockResolvedValue({ ...result, truncated: true });
    await expect(toolchain.json(["core", "search"])).rejects.toThrow("Refine a pesquisa");
  });
  it("allows replacing installed versions and skips core hooks on install and uninstall", async () => {
    const toolchain = new ArduinoToolchain(process.cwd(), new ProcessRunner(() => {}));
    const run = vi
      .spyOn(toolchain, "run")
      .mockResolvedValue({ stdout: "", stderr: "", exitCode: 0, cancelled: false, durationMs: 0 });
    await toolchain.installCore("STMicroelectronics:stm32@3.1.0");
    expect(run).toHaveBeenCalledWith([
      "core",
      "install",
      "STMicroelectronics:stm32@3.1.0",
      "--skip-post-install",
      "--skip-pre-uninstall",
    ]);
    await toolchain.removeCore("STMicroelectronics:stm32");
    expect(run).toHaveBeenLastCalledWith([
      "core",
      "uninstall",
      "STMicroelectronics:stm32",
      "--skip-post-install",
      "--skip-pre-uninstall",
    ]);
  });
});
