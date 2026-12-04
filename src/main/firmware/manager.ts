import { createHash, randomUUID } from "node:crypto";
import { open } from "node:fs/promises";
import { basename, extname } from "node:path";
import { projectById } from "../../registry";
import type { ArtifactCheck } from "../../shared/api";
import { resolveVariant } from "../../shared/projects";
export function validateArtifact(bytes: Buffer, expected: { size: number; sha256: string; format: string }) {
  if (bytes.length !== expected.size) throw new Error("Tamanho incompatível com o manifesto.");
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (hash !== expected.sha256)
    throw new Error("SHA-256 divergente. Este arquivo não é o artefato publicado.");
  if (
    expected.format === "elf" &&
    (bytes.length < 52 || !bytes.subarray(0, 4).equals(Buffer.from([0x7f, 69, 76, 70])))
  )
    throw new Error("Cabeçalho ELF inválido.");
  if (expected.format === "hex" && !/^:[0-9a-f]+/i.test(bytes.toString("ascii", 0, 32)))
    throw new Error("Cabeçalho Intel HEX inválido.");
  if (
    expected.format === "uf2" &&
    (bytes.length % 512 !== 0 || bytes.readUInt32LE(0) !== 0x0a324655 || bytes.readUInt32LE(4) !== 0x9e5d5157)
  )
    throw new Error("Cabeçalho UF2 inválido.");
  return hash;
}
export class FirmwareManager {
  constructor(private resolveProject = projectById) {}
  async inspect(
    selection: {
      projectId: string;
      releaseId: string;
      options: Record<string, string>;
      boardId: string;
      method: string;
    },
    choose: (format: string) => Promise<string | null>,
  ): Promise<ArtifactCheck | null> {
    const project = this.resolveProject(selection.projectId);
    if (!project || project.maturity === "planned")
      throw new Error("Este projeto ainda não distribui firmware validado para instalação.");
    const variant = resolveVariant(project, selection.releaseId, selection.options);
    if (
      !variant?.boardIds.includes(selection.boardId) ||
      !variant.methods.some((method) => method === selection.method)
    )
      throw new Error("Combinação de versão, opções, placa ou método não disponível.");
    const file = await choose(variant.artifact.format);
    if (!file) return null;
    if (extname(file).toLowerCase() !== `.${variant.artifact.format}`)
      throw new Error("Formato diferente do definido no manifesto.");
    const handle = await open(file, "r");
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size !== variant.artifact.size || info.size > 64 * 1024 * 1024)
        throw new Error("Arquivo incompatível com o tamanho declarado.");
      const buffer = Buffer.alloc(variant.artifact.size + 1);
      let length = 0;
      while (length < buffer.length) {
        const { bytesRead } = await handle.read(
          buffer,
          length,
          Math.min(buffer.length - length, 1024 * 1024),
          length,
        );
        if (!bytesRead) break;
        length += bytesRead;
      }
      const hash = validateArtifact(buffer.subarray(0, length), variant.artifact);
      return {
        id: randomUUID(),
        projectId: project.id,
        releaseId: selection.releaseId,
        variantId: variant.id,
        name: basename(file),
        size: info.size,
        sha256: hash,
        status: "integrity-verified",
        message:
          "Integridade conferida. Compatibilidade física e gravação dependem de adaptador validado; nenhuma gravação foi iniciada.",
      };
    } finally {
      await handle.close();
    }
  }
}
