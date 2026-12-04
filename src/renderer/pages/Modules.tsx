import { Code2, Construction, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
export function EmptyModule({ title, description }: { title: string; description: string }) {
  return (
    <div className="page">
      <div className="eyebrow">WORK IN PROGRESS / COMMUNITY FOUNDATION</div>
      <h1>{title}</h1>
      <div className="empty-state">
        <Construction size={46} />
        <span className="eyebrow">EM DESENVOLVIMENTO</span>
        <h2>O PRÓXIMO PASSO ESTÁ EM CONSTRUÇÃO.</h2>
        <p>{description}</p>
        <p className="muted">Consulte o catálogo e o estado de validação de cada integração.</p>
        <Button asChild variant="outline">
          <Link to="/">Voltar ao início</Link>
        </Button>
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
          <strong>Código aberto e contribuição comunitária.</strong>
          <p>O repositório oficial é github.com/imbluezera/DSW-Hub. Discord ainda não foi anunciado.</p>
        </div>
      </div>
    </div>
  );
}
export function RepositoryPage() {
  return (
    <div className="page">
      <span className="eyebrow">COMMUNITY / OPEN SOURCE</span>
      <h1>CÓDIGO ABERTO. FUTURO COMPARTILHADO.</h1>
      <p className="intro">O código e as contribuições do DSW Hub estão no repositório oficial.</p>
      <p>https://github.com/imbluezera/DSW-Hub</p>
      <Button onClick={() => void window.hub.openOfficialRepository()}>Abrir GitHub oficial ↗</Button>
    </div>
  );
}
