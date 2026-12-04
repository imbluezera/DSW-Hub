import { Link } from "react-router-dom";
import { banners } from "../banners/data";
import { Button } from "../components/ui/button";
import { useTheme } from "../themes/provider";
export function Settings() {
  const { prefs, setPrefs } = useTheme();
  return (
    <div className="page settings-page">
      <div className="eyebrow">SYSTEM / PREFERENCES</div>
      <h1>DO SEU JEITO.</h1>
      <p className="intro">Preferências salvas neste computador. Sem contas. Sem servidores.</p>
      <section className="panel settings-panel">
        <h2>BANNERS & MOVIMENTO</h2>
        <label>
          Modo do banner
          <select
            value={prefs.banner.mode}
            onChange={(e) =>
              setPrefs((p) => ({
                ...p,
                banner: { ...p.banner, mode: e.target.value as typeof p.banner.mode },
              }))
            }
          >
            <option value="fixed">Banner fixo</option>
            <option value="random">Aleatório ao iniciar</option>
            <option value="rotation">Rotação automática</option>
            <option value="minimal">Minimalista sem imagem</option>
          </select>
        </label>
        <label>
          Banner preferido
          <select
            value={prefs.banner.id}
            onChange={(e) => setPrefs((p) => ({ ...p, banner: { ...p.banner, id: e.target.value } }))}
          >
            {banners.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} / {b.subtitle}
              </option>
            ))}
          </select>
        </label>
        <label>
          Intervalo de rotação
          <select
            value={prefs.banner.interval}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, banner: { ...p.banner, interval: Number(e.target.value) } }))
            }
          >
            {[5, 12, 20, 30, 60, 120].map((n) => (
              <option value={n} key={n}>
                {n} segundos
              </option>
            ))}
          </select>
        </label>
        <label className="toggle-row">
          <span>
            <strong>Permitir animações e rotação</strong>
            <small>
              A preferência do sistema por movimento reduzido sempre é respeitada. A rotação pausa ao
              interagir com o banner.
            </small>
          </span>
          <input
            type="checkbox"
            checked={prefs.animations}
            onChange={(e) => setPrefs((p) => ({ ...p, animations: e.target.checked }))}
          />
        </label>
      </section>
      <section className="panel settings-panel">
        <h2>ESPAÇO DE TRABALHO</h2>
        <label className="toggle-row">
          <span>Sidebar recolhida</span>
          <input
            type="checkbox"
            checked={prefs.sidebarCollapsed}
            onChange={(e) => setPrefs((p) => ({ ...p, sidebarCollapsed: e.target.checked }))}
          />
        </label>
        <Button variant="outline" asChild>
          <Link to="/themes">Abrir Theme Studio</Link>
        </Button>
      </section>
      <section className="panel settings-panel">
        <h2>SOBRE O DSW HUB</h2>
        <p>Versão {__APP_VERSION__} · Community Foundation · Licença MIT</p>
        <p className="muted">
          Descoberta de dispositivos e monitor serial disponíveis. Integrações do catálogo são planejadas;
          gravação de firmware permanece bloqueada. A IDE foi descontinuada.
        </p>
      </section>
    </div>
  );
}
