import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, open, readdir, readFile, realpath, rename, stat, unlink } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { blinkSource, type Project, relativeFileSchema, type SourceFile } from "../../shared/workshop";

const editable = new Set([
  ".ino",
  ".c",
  ".cpp",
  ".cc",
  ".cxx",
  ".h",
  ".hpp",
  ".s",
  ".json",
  ".md",
  ".txt",
  ".ini",
  ".cfg",
  ".conf",
  ".yaml",
  ".yml",
  ".cmake",
  ".ld",
  ".ioc",
  ".properties",
  ".csv",
  ".gitignore",
]);
const ignored = new Set([".git", "node_modules", ".pio", "build", "dist", ".dsw", ".cache"]);
export const digest = (text: string) => createHash("sha256").update(text).digest("hex");
export function isWithin(root: string, target: string) {
  const rel = relative(root, target);
  return !isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`);
}
export function isEditable(path: string) {
  return (
    editable.has(extname(path).toLowerCase()) ||
    ["Makefile", "CMakeLists.txt", ".gitignore"].includes(basename(path))
  );
}
export class WorkspaceService {
  project: Project | null = null;
  dirty = new Set<string>();
  async load(root: string): Promise<Project> {
    const canonical = await realpath(root);
    if (!(await stat(canonical)).isDirectory()) throw new Error("Escolha uma pasta de projeto.");
    const files: Project["files"] = [];
    let truncated = false;
    const walk = async (folder: string, depth: number) => {
      if (depth > 12 || files.length >= 2000) {
        truncated = true;
        return;
      }
      const entries = await readdir(folder, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isSymbolicLink() || ignored.has(entry.name)) continue;
        const absolute = join(folder, entry.name);
        if (!isWithin(canonical, await realpath(absolute))) continue;
        if (entry.isDirectory()) await walk(absolute, depth + 1);
        else if (entry.isFile() && isEditable(entry.name)) {
          if (files.length >= 2000) {
            truncated = true;
            break;
          }
          files.push({
            path: relative(canonical, absolute).split(sep).join("/"),
            size: (await stat(absolute)).size,
          });
        }
      }
    };
    await walk(canonical, 0);
    files.sort((a, b) => a.path.localeCompare(b.path));
    const names = new Set(files.map((f) => f.path));
    const system: Project["system"] = names.has("platformio.ini")
      ? "platformio"
      : names.has("CMakeLists.txt")
        ? "cmake"
        : names.has("Makefile")
          ? "make"
          : files.some((f) => f.path.endsWith(".ino"))
            ? "arduino"
            : "unknown";
    const previous = this.project;
    this.project = {
      id: previous?.root === canonical ? previous.id : randomUUID(),
      name: basename(canonical),
      root: canonical,
      files,
      truncated,
      system,
      mode: system === "arduino" ? "arduino" : "project",
      trusted: previous?.root === canonical ? previous.trusted : false,
    };
    if (previous?.root !== canonical) this.dirty.clear();
    return this.project;
  }
  requireProject() {
    if (!this.project) throw new Error("Abra ou crie um projeto primeiro.");
    return this.project;
  }
  async safeFile(path: string, create = false) {
    const project = this.requireProject();
    relativeFileSchema.parse(path);
    if (!isEditable(path)) throw new Error("Tipo de arquivo não editável nesta fase.");
    const target = resolve(project.root, path);
    if (!isWithin(project.root, target)) throw new Error("Arquivo fora do projeto.");
    let current = project.root;
    const parts = path.split("/");
    for (let i = 0; i < parts.length; i++) {
      current = join(current, parts[i]);
      try {
        const info = await lstat(current);
        if (info.isSymbolicLink() || !isWithin(project.root, await realpath(current)))
          throw new Error("Links simbólicos/junctions não são permitidos.");
        if (i < parts.length - 1 && !info.isDirectory()) throw new Error("Pasta inválida.");
        if (i === parts.length - 1 && !info.isFile()) throw new Error("Selecione um arquivo regular.");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT" || !create) throw error;
        if (i < parts.length - 1) await mkdir(current);
      }
    }
    return target;
  }
  async read(path: string): Promise<SourceFile> {
    const target = await this.safeFile(path);
    if ((await stat(target)).size > 2 * 1024 * 1024)
      throw new Error("Arquivo acima do limite de edição de 2 MiB.");
    const text = await readFile(target, "utf8");
    if (text.includes("\0")) throw new Error("Arquivo binário não pode ser aberto no editor.");
    return { path, text, hash: digest(text) };
  }
  async save(path: string, text: string, expectedHash: string): Promise<SourceFile> {
    if (Buffer.byteLength(text, "utf8") > 2 * 1024 * 1024)
      throw new Error("Arquivo acima do limite de 2 MiB.");
    const target = await this.safeFile(path);
    const temporary = join(dirname(target), `.dsw-save-${randomUUID()}.tmp`);
    const current = await this.read(path);
    if (current.hash !== expectedHash)
      throw new Error(
        "O arquivo mudou no disco. Reabra-o antes de salvar para evitar sobrescrever alterações externas.",
      );
    const handle = await open(temporary, "wx", (await stat(target)).mode);
    try {
      try {
        await handle.writeFile(text, "utf8");
        await handle.sync();
      } finally {
        await handle.close();
      }
      if ((await this.read(path)).hash !== expectedHash)
        throw new Error(
          "O arquivo mudou no disco. Reabra-o antes de salvar para evitar sobrescrever alterações externas.",
        );
      await this.safeFile(path);
      await rename(temporary, target);
    } finally {
      await unlink(temporary).catch(() => {});
    }
    this.dirty.delete(path);
    return { path, text, hash: digest(text) };
  }
  async create(path: string) {
    const target = await this.safeFile(path, true);
    const handle = await open(target, "wx");
    await handle.close();
    await this.load(this.requireProject().root);
    return this.read(path);
  }
  async createSketch(parent: string, name: string) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,47}$/.test(name)) throw new Error("Nome de sketch inválido.");
    const target = join(await realpath(parent), name);
    await mkdir(target);
    const handle = await open(join(target, `${name}.ino`), "wx");
    try {
      await handle.writeFile(blinkSource);
    } finally {
      await handle.close();
    }
    return this.load(target);
  }
  async validateArduino() {
    const project = this.requireProject();
    if (!project.trusted)
      throw new Error("Confie explicitamente no workspace antes de compilar. Builds podem executar código.");
    if (project.system !== "arduino")
      throw new Error(
        `Adaptador ${project.system} ainda não implementado. O projeto original foi preservado.`,
      );
    if (!project.files.some((f) => f.path === `${project.name}.ino`))
      throw new Error(`O sketch principal deve se chamar ${project.name}.ino e ficar na raiz da pasta.`);
    if (this.dirty.size) throw new Error("Salve as alterações antes de compilar.");
    // Reject symlinks across the full tree as the CLI can load files beyond the editor's allowlist.
    let count = 0;
    const inspect = async (directory: string, depth: number) => {
      if (depth > 20 || ++count > 10000) throw new Error("Projeto excede o limite de inspeção segura.");
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        const absolute = join(directory, entry.name);
        if (entry.isSymbolicLink() || !isWithin(project.root, await realpath(absolute)))
          throw new Error("Remova links simbólicos/junctions do projeto antes do build.");
        if (entry.isDirectory() && entry.name !== ".git") await inspect(absolute, depth + 1);
      }
    };
    await inspect(project.root, 0);
    return project;
  }
}
