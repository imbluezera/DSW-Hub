import { Cpu, Download, FolderOpen, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { OperationConsole, WorkshopFeedback } from "../workshop/WorkshopFeedback";
import { useWorkshop } from "../workshop/WorkshopProvider";

export function BoardManager() {
  const w = useWorkshop();
  const [query, setQuery] = useState("arduino:avr");
  const [spec, setSpec] = useState("arduino:avr@1.8.6");
  const [libraryQuery, setLibraryQuery] = useState("");
  const [librarySpec, setLibrarySpec] = useState("");
  const loadCores = () =>
    w.perform(async () => {
      w.setCores(await w.api.cores(query));
      await w.loadBoards();
    });
  return (
    <div className="page board-manager">
      <div className="workshop-heading">
        <div>
          <span className="eyebrow">DEVELOPMENT / BOARDS & TOOLCHAINS</span>
          <h1>
            BOARD MANAGER<span className="accent-text">.</span>
          </h1>
        </div>
        <Link className="back-link" to="/workshop">
          Voltar ao Workshop
        </Link>
      </div>
      <WorkshopFeedback />
      <section className="panel toolchain-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FIRST ADAPTER / REAL TOOLING</span>
            <h2>ARDUINO CLI</h2>
          </div>
          <Cpu size={28} className="accent-text" />
        </div>
        <div className="toolchain-detail">
          <span className={w.tool ? "status-success" : "status-warning"}>
            {w.tool ? `Detectado · versão ${w.tool.version}` : "Não configurado"}
          </span>
          <p>
            {w.tool?.path ??
              "Instale o Arduino CLI pela fonte oficial ou selecione uma instalação existente. Nenhum compilador é instalado automaticamente."}
          </p>
          {w.tool && (
            <details>
              <summary>Identidade do executável</summary>
              <code>SHA-256: {w.tool.sha256}</code>
              <p>Ferramenta externa. O Hub não remove instalações que não gerenciou.</p>
            </details>
          )}
        </div>
        <div className="toolbar">
          <Button
            variant="outline"
            disabled={w.busy}
            onClick={() => void w.perform(async () => w.setTool(await w.api.detectTool()))}
          >
            <Search size={15} />
            Detectar
          </Button>
          <Button
            variant="outline"
            disabled={w.busy}
            onClick={() =>
              void w.perform(async () => {
                const tool = await w.api.selectTool();
                if (tool) w.setTool(tool);
              })
            }
          >
            <FolderOpen size={15} />
            Selecionar executável
          </Button>
          <Button
            disabled={w.busy || !w.tool}
            onClick={() =>
              void w.perform(async () => {
                await w.api.updateIndexes();
                w.setNotice("Índices oficiais atualizados.");
              })
            }
          >
            <RefreshCw size={15} />
            Atualizar índices oficiais
          </Button>
        </div>
        <p className="footnote muted">
          Arduino CLI é GPL-3.0. Ele é executado como ferramenta externa, não está incorporado ao código MIT
          do Hub. Instalação, atualização automática e remoção gerenciada são contratos futuros.
        </p>
      </section>
      <section className="panel board-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">BOARD CORES</span>
            <h2>CONTROLADORAS DISPONÍVEIS</h2>
          </div>
          <ShieldCheck size={22} className="accent-text" />
        </div>
        <form
          className="search-row"
          onSubmit={(event) => {
            event.preventDefault();
            void loadCores();
          }}
        >
          <label>
            Pesquisar cores
            <Input
              aria-label="Pesquisar cores"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="arduino:avr"
            />
          </label>
          <Button variant="outline" disabled={w.busy || !w.tool} type="submit">
            <Search size={15} />
            Consultar
          </Button>
          <Button
            variant="outline"
            disabled={w.busy || !w.tool}
            type="button"
            onClick={() =>
              void w.perform(async () => {
                w.setCores(await w.api.cores(""));
                await w.loadBoards();
              })
            }
          >
            Somente instalados
          </Button>
        </form>
        {w.cores.length ? (
          <div className="workshop-table">
            <table>
              <thead>
                <tr>
                  <th>Core</th>
                  <th>Instalada</th>
                  <th>Mais recente no índice</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {w.cores.map((core) => (
                  <tr key={core.id}>
                    <td>
                      <strong>{core.name}</strong>
                      <code>{core.id}</code>
                    </td>
                    <td>{core.installed || "Não instalado"}</td>
                    <td>{core.latest || "Não informado"}</td>
                    <td>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={w.busy || !core.latest}
                        onClick={() => {
                          setSpec(`${core.id}@${core.latest}`);
                        }}
                      >
                        Selecionar versão
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">Consulte o índice ou as instalações locais. Nenhum resultado é presumido.</p>
        )}
        <form
          className="search-row install-row"
          onSubmit={(event) => {
            event.preventDefault();
            void w.perform(async () => {
              if (await w.api.installCore(spec)) {
                w.setNotice(`Core ${spec} instalado.`);
                await w.loadBoards();
                w.setCores(await w.api.cores(query));
              }
            });
          }}
        >
          <label>
            Core e versão explícita
            <Input
              aria-label="Core e versão"
              value={spec}
              onChange={(event) => setSpec(event.target.value)}
            />
          </label>
          <Button type="submit" disabled={w.busy || !w.tool || !spec}>
            <Download size={15} />
            Revisar instalação
          </Button>
        </form>
        <p className="footnote muted">
          A instalação exige confirmação nativa e utiliza um diretório isolado do Hub. Scripts de instalação
          de drivers não são executados. Selecionar placa/FQBN não conecta nem grava dispositivos.
        </p>
      </section>
      <section className="panel board-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ARDUINO MODE</span>
            <h2>BIBLIOTECAS</h2>
          </div>
        </div>
        <form
          className="search-row"
          onSubmit={(event) => {
            event.preventDefault();
            void w.perform(async () => w.setLibraries(await w.api.libraries(libraryQuery)));
          }}
        >
          <label>
            Pesquisar bibliotecas (vazio lista instaladas)
            <Input
              aria-label="Pesquisar bibliotecas"
              value={libraryQuery}
              onChange={(event) => setLibraryQuery(event.target.value)}
              placeholder="Nome da biblioteca"
            />
          </label>
          <Button variant="outline" type="submit" disabled={w.busy || !w.tool}>
            Consultar
          </Button>
        </form>
        {w.libraries.length > 0 && (
          <div className="library-results">
            {w.libraries.map((library) => (
              <div key={library.name}>
                <span>
                  <strong>{library.name}</strong>
                  <small>
                    Instalada: {library.installed || "não"} · Índice: {library.latest || "não consultado"}
                  </small>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!library.latest}
                  onClick={() => setLibrarySpec(`${library.name}@${library.latest}`)}
                >
                  Selecionar
                </Button>
              </div>
            ))}
          </div>
        )}
        <form
          className="search-row"
          onSubmit={(event) => {
            event.preventDefault();
            void w.perform(async () => {
              if (await w.api.installLibrary(librarySpec)) {
                w.setNotice(`Biblioteca ${librarySpec} instalada.`);
                w.setLibraries(await w.api.libraries(libraryQuery));
              }
            });
          }}
        >
          <label>
            Nome e versão da biblioteca
            <Input
              aria-label="Biblioteca e versão"
              value={librarySpec}
              onChange={(event) => setLibrarySpec(event.target.value)}
              placeholder="Nome@1.0.0"
            />
          </label>
          <Button type="submit" disabled={w.busy || !w.tool || !librarySpec}>
            Revisar instalação
          </Button>
        </form>
      </section>
      <div className="mode-notice">
        PlatformIO, CMake, Make e ARM GNU Toolchain possuem contratos de extensão. Seus gerenciadores e
        adaptadores ainda não estão implementados.
      </div>
      <OperationConsole />
    </div>
  );
}
