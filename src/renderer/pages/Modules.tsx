import { BookOpen, ChevronLeft, Code2, Construction, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ProjectArt } from "../components/Artwork";
import { ProjectCard } from "../components/ProjectCard";
import { Button } from "../components/ui/button";
import { projects } from "../data/projects";
export function EmptyModule({ title, description }: { title: string; description: string }) {
  return (
    <div className="page">
      <div className="eyebrow">WORK IN PROGRESS / PHASE 01</div>
      <h1>{title}</h1>
      <div className="empty-state">
        <Construction size={46} />
        <span className="eyebrow">EM DESENVOLVIMENTO</span>
        <h2>O PRÓXIMO PASSO ESTÁ EM CONSTRUÇÃO.</h2>
        <p>{description}</p>
        <p className="muted">Esta versão oferece a fundação visual e a personalização do DSW Hub.</p>
        <Button asChild variant="outline">
          <Link to="/">Voltar ao início</Link>
        </Button>
      </div>
    </div>
  );
}
export function Projects() {
  return (
    <div className="page">
      <div className="eyebrow">DISCOVER / DIY CULTURE</div>
      <h1>DA IDEIA AO COCKPIT.</h1>
      <p className="intro">
        Três conceitos demonstrativos para explorar a futura experiência do catálogo. Não são guias de
        montagem.
      </p>
      <div className="project-grid">
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>
    </div>
  );
}
export function ProjectDetail() {
  const { id } = useParams();
  const project = projects.find((p) => p.id === id);
  if (!project)
    return (
      <EmptyModule
        title="Projeto não encontrado"
        description="Este projeto não faz parte do catálogo demonstrativo."
      />
    );
  return (
    <div className="page">
      <Link to="/projects" className="back-link">
        <ChevronLeft size={16} /> Projetos DIY
      </Link>
      <div className="eyebrow">PROJETO DEMONSTRATIVO / {project.category}</div>
      <h1>{project.name}</h1>
      <div className="detail-art">
        <ProjectArt kind={project.kind} />
      </div>
      <p className="intro">{project.description}</p>
      <div className="notice">
        <BookOpen />
        <div>
          <strong>Um conceito, por enquanto.</strong>
          <p>
            Documentação, lista de materiais e instruções de montagem estarão disponíveis em uma fase futura.
            Nenhuma função de hardware é executada aqui.
          </p>
        </div>
      </div>
    </div>
  );
}
export function Community() {
  return (
    <div className="page">
      <div className="eyebrow">COMMUNITY ENGINEERED</div>
      <h1>
        CONHECIMENTO ABERTO.
        <br />
        <span className="accent-text">CAMINHOS SEM LIMITES.</span>
      </h1>
      <p className="intro">
        O DSW Hub nasce da cultura de fazer, aprender e compartilhar. Um aplicativo gratuito e open source
        para quem constrói seu próprio volante, seu cockpit e sua experiência.
      </p>
      <div className="community-values">
        {[
          {
            Icon: Code2,
            title: "OPEN SOURCE",
            text: "Software aberto para estudar, melhorar e compartilhar.",
          },
          {
            Icon: Construction,
            title: "OPEN HARDWARE",
            text: "Ideias de projetos e conhecimento que circulam livremente.",
          },
          {
            Icon: Users,
            title: "OPEN ROAD",
            text: "Cada pessoa constrói do seu jeito. A comunidade avança junto.",
          },
        ].map(({ Icon, title, text }) => (
          <div className="panel" key={title}>
            <Icon />
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <div className="notice">
        <Users />
        <div>
          <strong>Os canais oficiais ainda serão anunciados.</strong>
          <p>Discord e organização GitHub não possuem links publicados nesta fase.</p>
        </div>
      </div>
    </div>
  );
}
