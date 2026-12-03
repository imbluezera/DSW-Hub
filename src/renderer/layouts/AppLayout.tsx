import {
  ChevronRight,
  CircuitBoard,
  Code2,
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
  Terminal,
  Users,
  Wrench,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Button } from "../components/ui/button";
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
    title: "DEVELOPMENT",
    items: [
      { path: "/workshop", label: "Workshop", icon: Code2 },
      { path: "/boards", label: "Board Manager", icon: CircuitBoard },
      { path: "/serial", label: "Serial Monitor", icon: Terminal },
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
  const { prefs, setPrefs, themes, active, storageError } = useTheme();
  const location = useLocation();
  const page =
    navGroups.flatMap((g) => g.items).find((i) => i.path === location.pathname)?.label ??
    "Projeto demonstrativo";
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
                  end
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
            <span>PHASE 02</span>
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
            <span className="device-status" title="Monitoramento de dispositivos ainda não disponível">
              <Radio size={15} /> Monitoramento em desenvolvimento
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
