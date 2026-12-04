import { ChevronRight, Cpu, Gamepad2, MoveUpRight, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { Hero } from "../banners/Hero";
import { ProjectCard } from "../components/ProjectCard";
import { projects } from "../data/projects";
export function Home() {
  return (
    <div className="page home-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR NEXT BUILD STARTS HERE</div>
          <h1>SUA GARAGEM. SUAS REGRAS.</h1>
        </div>
        <span className="phase-label">
          COMMUNITY FOUNDATION <b>03</b>
        </span>
      </div>
      <Hero />
      <div className="quick-grid">
        {[
          {
            icon: Gamepad2,
            title: "Meus dispositivos",
            text: "Seu hardware, em um só lugar.",
            path: "/devices",
            index: "01",
          },
          {
            icon: Cpu,
            title: "Firmwares",
            text: "Prepare o próximo passo do seu projeto.",
            path: "/firmwares",
            index: "02",
          },
          {
            icon: Wrench,
            title: "Ferramentas",
            text: "O essencial para construir e configurar.",
            path: "/tools",
            index: "03",
          },
        ].map(({ icon: Icon, title, text, path, index }) => (
          <Link className="quick-card" key={path} to={path}>
            <span className="quick-icon">
              <Icon size={23} />
            </span>
            <div>
              <div className="quick-title">
                <h3>{title}</h3>
                <span>{index}</span>
              </div>
              <p>{text}</p>
              <small>{path === "/firmwares" ? "FUNDAÇÃO / SEM GRAVAÇÃO" : "ABRIR"}</small>
            </div>
            <ChevronRight size={18} />
          </Link>
        ))}
      </div>
      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow">IDEIAS PARA TIRAR DO PAPEL</span>
            <h2>
              PROJETOS EM DESTAQUE<span className="count">{String(projects.length).padStart(2, "0")}</span>
            </h2>
          </div>
          <Link to="/projects">
            Explorar projetos <ChevronRight size={16} />
          </Link>
        </div>
        <div className="project-grid">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </section>
      <Link className="community-strip" to="/community">
        <div className="community-symbol">
          共同<small>COLLABORATION</small>
        </div>
        <div>
          <span className="eyebrow">FEITO POR QUEM CONSTRÓI</span>
          <h2>OPEN SOURCE / OPEN HARDWARE / OPEN ROAD</h2>
          <p>Uma comunidade que compartilha conhecimento e constrói novos caminhos.</p>
        </div>
        <MoveUpRight size={25} />
      </Link>
    </div>
  );
}
