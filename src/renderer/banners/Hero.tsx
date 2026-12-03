import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GarageArt } from "../components/Artwork";
import { Button } from "../components/ui/button";
import { useTheme } from "../themes/provider";
import { banners } from "./data";

const startupRandomIndex = Math.floor(Math.random() * banners.length);
export function Hero() {
  const { prefs } = useTheme();
  const [index, setIndex] = useState(() =>
    prefs.banner.mode === "random"
      ? startupRandomIndex
      : Math.max(
          0,
          banners.findIndex((b) => b.id === prefs.banner.id),
        ),
  );
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(m.matches);
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (prefs.banner.mode !== "random")
      setIndex(
        Math.max(
          0,
          banners.findIndex((b) => b.id === prefs.banner.id),
        ),
      );
  }, [prefs.banner.id, prefs.banner.mode]);
  useEffect(() => {
    if (prefs.banner.mode !== "rotation" || !prefs.animations || reduced || paused) return;
    const id = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % banners.length);
    }, prefs.banner.interval * 1000);
    return () => clearInterval(id);
  }, [prefs.banner, prefs.animations, reduced, paused]);
  const banner = banners[index];
  return (
    <section
      className={`hero ${prefs.banner.mode === "minimal" ? "minimal" : ""}`}
      aria-roledescription="carrossel"
      aria-label="Manifesto DSW"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <div className="hero-copy">
        <div className="eyebrow">
          <span>{String(index + 1).padStart(2, "0")}</span> / {banner.eyebrow}
        </div>
        <h2>
          {banner.title}
          <br />
          <em>{banner.subtitle}</em>
        </h2>
        <p>{banner.editorial}</p>
        <div className="hero-actions">
          <Button asChild>
            <Link to="/projects">
              Explorar projetos <ChevronRight size={16} />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/community">Conheça a comunidade</Link>
          </Button>
        </div>
      </div>
      {prefs.banner.mode !== "minimal" && banner.image === "garage" && (
        <div className="hero-art">
          <GarageArt />
        </div>
      )}
      <div className="hero-bottom">
        <span className="hero-motto">自由に作る。 / CRIE LIVREMENTE.</span>
        <div className="banner-controls">
          <Link to="/settings" aria-label="Preferências de banners">
            <SlidersHorizontal size={15} />
          </Link>
          <button
            type="button"
            aria-label="Banner anterior"
            onClick={() => setIndex((i) => (i + banners.length - 1) % banners.length)}
          >
            <ChevronLeft size={17} />
          </button>
          {banners.map((b, i) => (
            <button
              type="button"
              key={b.id}
              className={i === index ? "selected" : ""}
              aria-label={`Banner ${i + 1}: ${b.title}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              {String(i + 1).padStart(2, "0")}
            </button>
          ))}
          <button
            type="button"
            aria-label="Próximo banner"
            onClick={() => setIndex((i) => (i + 1) % banners.length)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
