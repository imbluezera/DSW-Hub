import { createHash } from "node:crypto";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { validatedFlashAdapters } from "../src/main/firmware/flash";
import { FirmwareManager, validateArtifact } from "../src/main/firmware/manager";
import { projects } from "../src/registry";
import { ProjectDetails } from "../src/renderer/pages/ProjectCatalog";
import { requestSchemas } from "../src/shared/api";
import { parseProjectRegistry, projectManifestSchema, resolveVariant } from "../src/shared/projects";

const bytes = Buffer.from("SIMULATED TEST ONLY");
const hash = createHash("sha256").update(bytes).digest("hex");
const fixture = () => ({
  ...structuredClone(projects[0]),
  id: "test-only",
  name: "TEST ONLY",
  maturity: "experimental" as const,
  author: "Test fixture",
  license: "MIT",
  repository: "https://example.com/test",
  options: [
    {
      id: "sensor",
      label: "Sensor de teste",
      choices: [
        { id: "one", label: "Um" },
        { id: "two", label: "Dois" },
      ],
    },
  ],
  hardware: [
    {
      id: "test-board",
      name: "Test fixture board",
      microcontroller: "TEST ONLY",
      validated: false,
      regions: [{ id: "flash", start: 4096, size: 1024 }],
    },
  ],
  methods: [
    {
      id: "dfu-util" as const,
      connection: "Fixture only",
      recovery: "Fixture only",
      afterInstall: "Fixture only",
    },
  ],
  firmware: [
    {
      id: "test-release",
      version: "0.0.0-test",
      notes: "No real firmware",
      variants: [
        {
          id: "one",
          name: "Fixture one",
          options: { sensor: "one" },
          boardIds: ["test-board"],
          methods: ["dfu-util" as const],
          artifact: {
            format: "bin" as const,
            size: bytes.length,
            sha256: hash,
            region: "flash",
            address: 4096,
            memorySize: bytes.length,
          },
        },
      ],
    },
  ],
});
describe("Community registry and firmware foundation — test artifacts are not real firmware", () => {
  it("ships only four planned integrations without invented firmware, pinouts or licenses", () => {
    expect(projects).toHaveLength(4);
    expect(
      projects.every(
        (project) =>
          project.maturity === "planned" &&
          !project.firmware.length &&
          !project.pinout.length &&
          project.license === null,
      ),
    ).toBe(true);
    expect(validatedFlashAdapters).toHaveLength(0);
    expect(Object.keys(requestSchemas)).not.toContain("upload");
    expect(Object.keys(requestSchemas)).not.toContain("build");
    expect(Object.keys(requestSchemas)).not.toContain("readFile");
  });
  it("rejects unknown executable fields, duplicate IDs, invalid hashes and unsafe origins", () => {
    expect(projectManifestSchema.safeParse({ ...fixture(), command: "cmd.exe" }).success).toBe(false);
    expect(() => parseProjectRegistry([fixture(), fixture()])).toThrow();
    const bad = fixture();
    bad.firmware[0].variants[0].artifact.sha256 = "invalid";
    expect(projectManifestSchema.safeParse(bad).success).toBe(false);
    expect(projectManifestSchema.safeParse({ ...fixture(), repository: "file:///firmware" }).success).toBe(
      false,
    );
  });
  it("resolves only published feature combinations and checks board/method/memory references", () => {
    const project = projectManifestSchema.parse(fixture());
    expect(resolveVariant(project, "test-release", { sensor: "one" })?.id).toBe("one");
    expect(resolveVariant(project, "test-release", { sensor: "two" })).toBeNull();
    expect(resolveVariant(project, "test-release", { sensor: "one", unknown: "one" })).toBeNull();
    const bad = fixture();
    bad.firmware[0].variants[0].boardIds = ["unknown"];
    expect(projectManifestSchema.safeParse(bad).success).toBe(false);
    const overflow = fixture();
    overflow.firmware[0].variants[0].artifact.address = 999999;
    expect(projectManifestSchema.safeParse(overflow).success).toBe(false);
    const options = fixture();
    options.firmware[0].variants[0].options.sensor = "unknown";
    expect(projectManifestSchema.safeParse(options).success).toBe(false);
  });
  it("verifies a selected local test artifact against the exact manifest without execution", async () => {
    const project = projectManifestSchema.parse(fixture());
    const parent = await mkdtemp(join(tmpdir(), "dsw-firmware-test-"));
    const file = join(parent, "fixture.bin");
    await writeFile(file, bytes);
    const manager = new FirmwareManager(() => project);
    const result = await manager.inspect(
      {
        projectId: "test-only",
        releaseId: "test-release",
        options: { sensor: "one" },
        boardId: "test-board",
        method: "dfu-util",
      },
      async () => file,
    );
    expect(result?.sha256).toBe(hash);
    expect(result?.status).toBe("integrity-verified");
    await writeFile(file, Buffer.alloc(bytes.length));
    await expect(
      manager.inspect(
        {
          projectId: "test-only",
          releaseId: "test-release",
          options: { sensor: "one" },
          boardId: "test-board",
          method: "dfu-util",
        },
        async () => file,
      ),
    ).rejects.toThrow("SHA-256");
    expect(() => validateArtifact(bytes, { size: bytes.length + 1, sha256: hash, format: "bin" })).toThrow(
      "Tamanho",
    );
    const chooser = vi.fn();
    await expect(
      new FirmwareManager().inspect(
        { projectId: projects[0].id, releaseId: "none", options: {}, boardId: "none", method: "dfu-util" },
        chooser,
      ),
    ).rejects.toThrow("ainda não");
    expect(chooser).not.toHaveBeenCalled();
  });
  it("renders only existing detail sections and escapes community text", () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(ProjectDetails, { project: { ...projects[0], description: "<script>bad()</script>" } }),
      ),
    );
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("COMPONENTES NECESSÁRIOS");
    expect(html).not.toContain("PINAGEM");
    expect(html).toContain("CRÉDITOS E LICENÇA");
  });
});
