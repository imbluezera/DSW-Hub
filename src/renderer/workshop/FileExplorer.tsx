import { FileCode2, Folder } from "lucide-react";
import { useWorkshop } from "./WorkshopProvider";
export function FileExplorer() {
  const { project, activeFile, busy, openFile, perform } = useWorkshop();
  const branch = (prefix: string): React.ReactNode => {
    const direct = project?.files.filter((file) => file.path.startsWith(prefix)) ?? [];
    const folders = [
      ...new Set(
        direct
          .filter((file) => file.path.slice(prefix.length).includes("/"))
          .map((file) => file.path.slice(prefix.length).split("/")[0]),
      ),
    ];
    const files = direct.filter((file) => !file.path.slice(prefix.length).includes("/"));
    return (
      <>
        {folders.map((folder) => (
          <details key={prefix + folder} open>
            <summary>
              <Folder size={14} />
              {folder}
            </summary>
            <div className="explorer-branch">{branch(`${prefix}${folder}/`)}</div>
          </details>
        ))}
        {files.map((file) => (
          <button
            type="button"
            key={file.path}
            className={activeFile === file.path ? "selected" : ""}
            aria-current={activeFile === file.path ? "true" : undefined}
            title={file.path}
            disabled={busy}
            onClick={() => void perform(() => openFile(file.path))}
          >
            <FileCode2 size={14} />
            <span>{file.path.slice(prefix.length)}</span>
          </button>
        ))}
      </>
    );
  };
  return (
    <nav className="file-explorer" aria-label="Arquivos do projeto">
      {project ? (
        <>
          <div className="explorer-root">
            <Folder size={14} />
            {project.name}
          </div>
          {branch("")}
          {project.truncated && (
            <p className="status-warning">Listagem limitada a 2.000 arquivos / 12 níveis.</p>
          )}
        </>
      ) : (
        <p>Abra uma pasta para explorar arquivos. Symlinks e pastas de build são omitidos.</p>
      )}
    </nav>
  );
}
