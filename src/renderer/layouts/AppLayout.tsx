import {
  ChevronRight,
  CodeXml,
  Compass,
  Cpu,
  Flag,
  Gamepad2,
  Home,
  MessageCircle,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Settings,
  Users,
  Wrench,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { hardwareCounts } from "../../shared/hardware";
import { Button } from "../components/ui/button";
import { useHardware } from "../hardware/HardwareProvider";
import { useTheme } from "../themes/provider";
export const navGroups = [
  {
    title: "WORKSPACE",
    items: [
      { path: "/", label: "Início", icon: Home },
      { path: "/devices", label: "Dispositivos", icon: Gamepad2 },
      { path: "/firmwares", label: "Firmwares", icon: Cpu },
    ],
  },
  {
    title: "DISCOVER",
    items: [
      { path: "/projects", label: "Projetos DIY", icon: Compass },
      { path: "/tools", label: "Ferramentas", icon: Wrench },
    ],
  },
  {
    title: "COMMUNITY",
    items: [
      { path: "/community", label: "Comunidade", icon: Users },
      { path: "/discord", label: "Discord", icon: MessageCircle },
      { path: "/github", label: "GitHub", icon: CodeXml },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { path: "/themes", label: "Theme Studio", icon: Palette },
      { path: "/settings", label: "Configurações", icon: Settings },
    ],
  },
];
export function AppLayout() {
  const hardware = useHardware();
  const counts = hardwareCounts(hardware.snapshot);
  const { prefs, setPrefs, themes, active, storageError } = useTheme();
  const location = useLocation();
  const page =
    navGroups.flatMap((g) => g.items).find((i) => i.path === location.pathname)?.label ??
    navGroups
      .flatMap((g) => g.items)
      .find((i) => i.path !== "/" && location.pathname.startsWith(`${i.path}/`))?.label ??
    "Rota não encontrada";
  return (
    <div className={`app-shell ${prefs.sidebarCollapsed ? "collapsed" : ""}`}>
      <aside className="sidebar">
        <NavLink to="/" className="brand" aria-label="DSW Hub início">
          <Flag />
          <span>
            DSW <b>{"//"}</b> HUB<small>DIY STEERING WHEEL</small>
          </span>
        </NavLink>
        <nav aria-label="Navegação principal">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.title}>
              <div className="nav-label">{group.title}</div>
              {group.items.map(({ path, label, icon: Icon }) => (
                <NavLink
                  to={path}
                  end={path === "/"}
                  key={path}
                  title={label}
                  className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {path === "/themes" && <i className="nav-tag">CREATE</i>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="edition">
            INDEPENDENT SOFTWARE
            <br />
            <strong>COMMUNITY BUILT.</strong>
          </div>
          <div className="version">
            v{__APP_VERSION__}
            <span>COMMUNITY</span>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <Button
              variant="ghost"
              size="icon"
              aria-label={prefs.sidebarCollapsed ? "Expandir sidebar" : "Recolher sidebar"}
              onClick={() => setPrefs((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed }))}
            >
              {prefs.sidebarCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
            <span className="crumb-root">Workspace</span>
            <ChevronRight size={14} />
            <span>{page}</span>
          </div>
          <div className="topbar-actions">
            <span
              className="device-status"
              title="Contagem de interfaces HID de jogos; teclados e mouses não são contados. Interfaces podem pertencer ao mesmo aparelho."
            >
              <Radio size={15} />{" "}
              {hardware.snapshot.sources.hid === "starting"
                ? "Iniciando monitoramento"
                : hardware.snapshot.sources.hid === "error"
                  ? "Monitoramento de controles indisponível"
                  : `HID de jogos: ${counts.game}`}{" "}
              ·{" "}
              {hardware.snapshot.sources.serial === "ready"
                ? `Seriais: ${counts.serial}`
                : "Serial indisponível"}
            </span>
            <label className="quick-theme">
              <Palette size={16} />
              <select
                aria-label="Tema rápido"
                value={active.id}
                onChange={(e) => setPrefs((p) => ({ ...p, activeTheme: e.target.value }))}
              >
                {themes.map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <NavLink to="/settings" className="icon-link" aria-label="Configurações">
              <Settings size={18} />
            </NavLink>
          </div>
        </header>
        {storageError && (
          <div role="alert" className="storage-alert">
            {storageError}
          </div>
        )}
        <main id="main-content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>DSW HUB / INDEPENDENT BY DESIGN</span>
          <span>BUILD YOUR OWN. DRIVE YOUR WAY.</span>
        </footer>
      </div>
    </div>
  );
}
