import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { categoryLabels, type ProjectManifest } from "../../shared/projects";
import { ProjectArt } from "./Artwork";
export function ProjectCard({ project }: { project: ProjectManifest }) {
  return (
    <Link className="project-card" to={`/projects/${project.id}`}>
      <div className="project-image">
        <span className="demo-label">
          {project.maturity === "planned" ? "INTEGRAÇÃO PLANEJADA" : project.maturity.toUpperCase()}
        </span>
        <ProjectArt kind={project.images[0]?.asset ?? "wheel"} />
      </div>
      <div className="project-content">
        <span className="eyebrow">{categoryLabels[project.category]}</span>
        <h3>
          {project.name}
          <ChevronRight size={19} />
        </h3>
        <p>{project.description}</p>
        <div className="project-meta">
          {project.difficulty === "unconfirmed" ? "Dificuldade não confirmada" : project.difficulty}
          <span>{project.firmware.length ? "FIRMWARE CADASTRADO" : "SEM FIRMWARE PUBLICADO"}</span>
        </div>
      </div>
    </Link>
  );
}
