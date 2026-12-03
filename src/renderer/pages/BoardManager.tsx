import { Cpu, Download, FolderOpen, RefreshCw, Search, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { indexUrlsSchema, suggestedBoardIndexes } from "../../shared/workshop";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { OperationConsole, WorkshopFeedback } from "../workshop/WorkshopFeedback";
import { useWorkshop } from "../workshop/WorkshopProvider";

export function BoardManager() {
  const w = useWorkshop();
  const [query, setQuery] = useState("");
  const [spec, setSpec] = useState("");
  const [urls, setUrls] = useState<string[]>([]);
  const [savedUrls, setSavedUrls] = useState<string[]>([]);
  const [view, setView] = useState<"all" | "installed" | "available">("all");
  const [versions, setVersions] = useState<Record<string, string>>({});
  const [libraryQuery, setLibraryQuery] = useState("");
  const [librarySpec, setLibrarySpec] = useState("");
  const { api, perform, setCores, tool } = w;
  const showPackageConsole = () =>
    document.getElementById("package-console")?.scrollIntoView({ behavior: "instant", block: "end" });
  const loadCores = () =>
    w.perform(async () => {
      w.setCores(await w.api.cores(query));
    });
  useEffect(() => {
    void perform(async () => {
      const values = await api.indexUrls();
      setUrls(values);
      setSavedUrls(values);
      if (tool) setCores(await api.cores(""));
    });
  }, [api, perform, setCores, tool]);
  const visibleCores = w.cores.filter((core) =>
    view === "installed" ? !!core.installed : view === "available" ? !core.installed : true,
  );
  const changeCore = async (selected: string) => {
    showPackageConsole();
    if (await w.api.installCore(selected)) {
      w.setNotice(`Core ${selected} instalado.`);
      w.setCores(await w.api.cores(query));
    }
  };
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
                showPackageConsole();
                await w.api.updateIndexes();
                w.setCores(await w.api.cores(query));
                w.setNotice("Índices oficiais e fontes adicionais atualizados.");
              })
            }
          >
            <RefreshCw size={15} />
            Atualizar índices
          </Button>
        </div>
        <p className="footnote muted">
          Arduino CLI é GPL-3.0. Ele é executado como ferramenta externa, não está incorporado ao código MIT
          do Hub. O gerenciamento do executável CLI em si ainda é futuro; os pacotes de placas são gerenciados
          abaixo.
        </p>
      </section>
      <section className="panel board-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">BOARD MANAGER URLS</span>
            <h2>FONTES ADICIONAIS DE PLACAS</h2>
          </div>
        </div>
        <p className="muted">
          Adicione os índices das famílias que deseja usar. Fontes personalizadas exigem confirmação e podem
          fornecer compiladores executáveis. Apenas URLs HTTPS, sem credenciais.
        </p>
        <div className="toolbar">
          {suggestedBoardIndexes.map((source) => (
            <Button
              key={source.name}
              variant="outline"
              disabled={w.busy || urls.includes(source.url) || urls.length >= 20}
              onClick={() => setUrls((current) => [...current, source.url])}
            >
              Adicionar {source.name}
            </Button>
          ))}
        </div>
        <div className="index-url-list">
          {urls.map((url, index) => (
            <div className="index-url-row" key={index}>
              <label>
                URL do índice {index + 1}
                <Input
                  aria-label={`URL do índice ${index + 1}`}
                  value={url}
                  disabled={w.busy}
                  onChange={(event) =>
                    setUrls((current) =>
                      current.map((value, position) => (position === index ? event.target.value : value)),
                    )
                  }
                />
              </label>
              <Button
                variant="ghost"
                aria-label={`Remover URL ${index + 1}`}
                disabled={w.busy}
                onClick={() => setUrls((current) => current.filter((_, position) => position !== index))}
              >
                <Trash2 size={16} />
              </Button>
            </div>
          ))}
        </div>
        <div className="toolbar">
          <Button
            variant="outline"
            disabled={w.busy || urls.length >= 20}
            onClick={() => setUrls((current) => [...current, ""])}
          >
            Adicionar URL personalizada
          </Button>
          <Button
            disabled={w.busy || JSON.stringify(urls) === JSON.stringify(savedUrls)}
            onClick={() =>
              void w.perform(async () => {
                const result = indexUrlsSchema.safeParse(urls);
                if (!result.success)
                  throw new Error(result.error.issues.map((issue) => issue.message).join(" "));
                if (await w.api.setIndexUrls(result.data)) {
                  const saved = await w.api.indexUrls();
                  setUrls(saved);
                  setSavedUrls(saved);
                  w.setNotice("Fontes salvas. Atualize os índices para consultar os pacotes.");
                }
              })
            }
          >
            Revisar e salvar fontes
          </Button>
          <Button variant="ghost" disabled={w.busy} onClick={() => setUrls(savedUrls)}>
            Descartar alterações
          </Button>
        </div>
      </section>
      <section className="panel board-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">BOARD CORES</span>
            <h2>PACOTES DE CONTROLADORAS</h2>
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
              placeholder="STM32, ESP32, Arduino…"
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
                setView("installed");
                w.setCores(await w.api.cores(query));
              })
            }
          >
            Somente instalados
          </Button>
        </form>
        <label className="core-filter">
          Mostrar pacotes
          <select
            aria-label="Filtrar pacotes"
            value={view}
            disabled={w.busy}
            onChange={(event) => setView(event.target.value as typeof view)}
          >
            <option value="all">Todos</option>
            <option value="installed">Instalados</option>
            <option value="available">Disponíveis para instalar</option>
          </select>
        </label>
        {visibleCores.length ? (
          <div className="workshop-table">
            <table>
              <thead>
                <tr>
                  <th>Core</th>
                  <th>Instalada</th>
                  <th>Versão disponível</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {visibleCores.map((core) => (
                  <tr key={core.id}>
                    <td>
                      <strong>{core.name}</strong>
                      <code>{core.id}</code>
                    </td>
                    <td>{core.installed || "Não instalado"}</td>
                    <td>
                      <select
                        aria-label={`Versão de ${core.id}`}
                        disabled={w.busy}
                        value={versions[core.id] ?? core.latest ?? core.versions[0] ?? ""}
                        onChange={(event) =>
                          setVersions((current) => ({ ...current, [core.id]: event.target.value }))
                        }
                      >
                        {core.versions.map((version) => (
                          <option value={version} key={version}>
                            {version}
                            {version === core.latest ? " · mais recente" : ""}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={w.busy || !(versions[core.id] ?? core.latest)}
                        onClick={() =>
                          void w.perform(() => changeCore(`${core.id}@${versions[core.id] ?? core.latest}`))
                        }
                      >
                        {core.installed
                          ? core.installed === (versions[core.id] ?? core.latest)
                            ? "Reinstalar"
                            : "Atualizar / trocar versão"
                          : "Instalar"}
                      </Button>
                      {core.installed && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={w.busy}
                          onClick={() =>
                            void w.perform(async () => {
                              showPackageConsole();
                              if (await w.api.removeCore(core.id)) {
                                w.setCores(await w.api.cores(query));
                                w.setNotice(`Core ${core.id} removido.`);
                              }
                            })
                          }
                        >
                          <Trash2 size={14} />
                          Remover
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">
            Nenhum pacote neste filtro. Atualize os índices e adicione a fonte da família desejada. Detectar o
            CLI não instala controladoras.
          </p>
        )}
        <form
          className="search-row install-row"
          onSubmit={(event) => {
            event.preventDefault();
            void w.perform(() => changeCore(spec));
          }}
        >
          <label>
            Core e versão explícita
            <Input
              aria-label="Core e versão"
              placeholder="Pacote e versão do índice"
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
              showPackageConsole();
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
