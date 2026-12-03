import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { projects } from "../data/projects";
import { ProjectArt } from "./Artwork";
export function ProjectCard({ project }: { project: (typeof projects)[number] }) {
  return (
    <Link className="project-card" to={`/projects/${project.id}`}>
      <div className="project-image">
        <span className="demo-label">DEMONSTRATIVO</span>
        <ProjectArt kind={project.kind} />
      </div>
      <div className="project-content">
        <span className="eyebrow">{project.category}</span>
        <h3>
          {project.name}
          <ChevronRight size={19} />
        </h3>
        <p>{project.description}</p>
        <div className="project-meta">
          {project.level}
          <span>CONCEITO DIY</span>
        </div>
      </div>
    </Link>
  );
}
