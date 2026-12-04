import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { projects } from "../../registry";
import { validatedConfigurators } from "../../shared/configurators";
import { categoryLabels, type ProjectManifest } from "../../shared/projects";
import { ProjectArt } from "../components/Artwork";
import { ProjectCard } from "../components/ProjectCard";
import { Button } from "../components/ui/button";
export function ProjectCatalog() {
  const [category, setCategory] = useState("all");
  const visible = projects.filter((project) => category === "all" || project.category === category);
  return (
    <div className="page">
      <span className="eyebrow">DISCOVER / COMMUNITY PROJECTS</span>
      <h1>DA IDEIA AO COCKPIT.</h1>
      <p className="intro">
        Conheça as integrações previstas. O catálogo informa o estado real de cada projeto; nenhum firmware é
        disponibilizado sem artefatos e metadados verificados.
      </p>
      <label className="catalog-filter">
        Categoria
        <select
          aria-label="Categoria de projetos"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="all">Todas</option>
          {Object.entries(categoryLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="project-grid">
        {visible.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
      {!visible.length && <p className="mode-notice">Ainda não há projetos cadastrados nesta categoria.</p>}
    </div>
  );
}
export function ProjectDetail() {
  const { id } = useParams();
  const project = projects.find((item) => item.id === id);
  if (!project)
    return (
      <div className="page">
        <h1>PROJETO NÃO ENCONTRADO.</h1>
        <Link to="/projects">Voltar ao catálogo</Link>
      </div>
    );
  return <ProjectDetails project={project} />;
}
export function ProjectDetails({ project }: { project: ProjectManifest }) {
  const configurator = validatedConfigurators.find(
    (item) => item.id === project.configurator && item.projectIds.includes(project.id),
  );
  return (
    <div className="page project-detail">
      <Link className="back-link" to="/projects">
        ← Projetos DIY
      </Link>
      <span className="eyebrow">
        {categoryLabels[project.category]} /{" "}
        {project.maturity === "planned" ? "INTEGRAÇÃO PLANEJADA" : project.maturity.toUpperCase()}
      </span>
      <h1>{project.name}</h1>
      <p className="intro">{project.description}</p>
      {project.images.map((image) => (
        <figure className="detail-art" key={image.asset}>
          <ProjectArt kind={image.asset} />
          <figcaption>{image.caption}</figcaption>
        </figure>
      ))}
      <div className="notice">
        <div>
          <strong>
            {project.maturity === "planned" ? "Integração ainda não implementada." : "Estado de validação"}
          </strong>
          <p>{project.validationNotes}</p>
        </div>
      </div>
      {project.hardware.length > 0 && (
        <section className="panel">
          <h2>HARDWARE COMPATÍVEL</h2>
          {project.hardware.map((board) => (
            <p key={board.id}>
              {board.name} · {board.microcontroller} ·{" "}
              {board.validated
                ? "Compatibilidade declarada validada no manifesto"
                : "Compatibilidade não validada"}
            </p>
          ))}
        </section>
      )}
      {project.components.length > 0 && (
        <section className="panel">
          <h2>COMPONENTES NECESSÁRIOS</h2>
          <ul>
            {project.components.map((component) => (
              <li key={component.name}>
                {component.quantity} × {component.name} — {component.notes}
              </li>
            ))}
          </ul>
        </section>
      )}
      {project.pinout.length > 0 && (
        <section className="panel">
          <h2>PINAGEM</h2>
          <table>
            <thead>
              <tr>
                <th>Pino</th>
                <th>Sinal</th>
                <th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {project.pinout.map((pin) => (
                <tr key={pin.pin}>
                  <td>{pin.pin}</td>
                  <td>{pin.signal}</td>
                  <td>{pin.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {project.documentation.map((document, index) => (
        <section className="panel" key={`${document.section}-${index}`}>
          <h2>{document.title}</h2>
          <p className="plain-document">{document.text}</p>
          {document.url && (
            <Button variant="outline" onClick={() => void window.hub.openProjectResource(project.id, index)}>
              Abrir documentação original
            </Button>
          )}
        </section>
      ))}
      {project.firmware.length > 0 && (
        <section className="panel">
          <h2>FIRMWARE</h2>
          <p>{project.firmware.length} versão(ões) publicadas no manifesto.</p>
          <Button asChild>
            <Link to={`/firmwares/${project.id}`}>Revisar firmware e opções</Link>
          </Button>
        </section>
      )}
      {configurator && (
        <section className="panel">
          <h2>CONFIGURAÇÃO</h2>
          <p>
            {configurator.name} — recursos declarados: {configurator.capabilities.join(", ")}
          </p>
        </section>
      )}
      <section className="panel">
        <h2>CRÉDITOS E LICENÇA</h2>
        <p>Autor: {project.author ?? "Não confirmado"}</p>
        {project.contributors.length > 0 && <p>Contribuidores: {project.contributors.join(", ")}</p>}
        <p>
          Licença do projeto/firmware:{" "}
          {project.license ?? "Não confirmada; não é presumida a licença MIT do Hub."}
        </p>
        {project.repository ? (
          <Button variant="outline" onClick={() => void window.hub.openProjectResource(project.id, -1)}>
            Repositório original
          </Button>
        ) : (
          <p>Repositório original ainda não confirmado no cadastro.</p>
        )}
      </section>
    </div>
  );
}
