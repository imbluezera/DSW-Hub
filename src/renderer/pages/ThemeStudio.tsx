import { AlertTriangle, Check, Copy, Download, Palette, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { contrastWarnings } from "../themes/contrast";
import { defaultTheme, officialThemes } from "../themes/official";
import { themeStyle, useTheme } from "../themes/provider";
import {
  MAX_THEME_BYTES,
  parseTheme,
  serializeTheme,
  type Theme,
  type TokenName,
  themeSchema,
  tokenNames,
} from "../themes/schema";

const labels: Record<TokenName, string> = {
  background: "Fundo",
  surface: "Painel",
  elevated: "Painel elevado",
  foreground: "Texto",
  mutedForeground: "Texto secundário",
  accent: "Destaque",
  accentForeground: "Texto do destaque",
  border: "Borda",
  input: "Campo",
  hover: "Hover",
  selection: "Seleção",
  focusRing: "Anel de foco",
  success: "Sucesso",
  warning: "Aviso",
  error: "Erro",
  info: "Informação",
};
function copyTheme(source: Theme): Theme {
  return {
    ...source,
    id: `custom-${crypto.randomUUID()}`,
    name: `${source.name.slice(0, 45)} — cópia`,
    author: "",
    tokens: { ...source.tokens },
  };
}
export function ThemeStudio() {
  const { active, prefs, setPrefs } = useTheme();
  const [draft, setDraft] = useState<Theme | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<Theme | null>(null);
  const [pending, setPending] = useState<Theme | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLElement>(null);
  const draftId = draft?.id;
  useEffect(() => {
    if (draftId) editorRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [draftId]);
  const notify = (text: string) => {
    setMessage(text);
    setError("");
  };
  const edit = (theme: Theme) => {
    if (draft) {
      setPending(theme);
      return;
    }
    setDraft(structuredClone(theme));
    setError("");
  };
  const isOfficial = (id: string) => officialThemes.some((t) => t.id === id);
  const save = () => {
    if (!draft) return;
    const parsed = themeSchema.safeParse(draft);
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
      return;
    }
    if (isOfficial(draft.id)) {
      setError("Duplique um tema oficial antes de editar.");
      return;
    }
    if (prefs.customThemes.length >= 100 && !prefs.customThemes.some((t) => t.id === draft.id)) {
      setError("Limite de 100 temas personalizados atingido.");
      return;
    }
    setPrefs((p) => ({
      ...p,
      customThemes: [...p.customThemes.filter((t) => t.id !== draft.id), parsed.data],
      activeTheme: draft.id,
    }));
    setDraft(null);
    notify("Tema salvo e aplicado.");
  };
  const exportTheme = (theme: Theme) => {
    try {
      const blob = new Blob([serializeTheme(theme)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${theme.id}.dswtheme`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("Tema exportado em .dswtheme.");
    } catch {
      setError("Não foi possível exportar: revise os campos do tema.");
    }
  };
  const importTheme = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const selected = input.files?.[0];
    if (!selected) return;
    try {
      if (!selected.name.toLowerCase().endsWith(".dswtheme"))
        throw new Error("Selecione um arquivo com extensão .dswtheme.");
      if (selected.size > MAX_THEME_BYTES) throw new Error("O arquivo excede o limite de 32 KB.");
      const theme = parseTheme(await selected.text());
      const imported = { ...theme, id: `custom-${crypto.randomUUID()}` };
      edit(imported);
      notify("Tema validado. Revise a prévia e salve para adicionar à biblioteca.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível ler o arquivo.");
      setMessage("");
    } finally {
      input.value = "";
    }
  };
  function card(theme: Theme, official: boolean) {
    return (
      <article className={`theme-card ${active.id === theme.id ? "is-active" : ""}`} key={theme.id}>
        <div className="theme-swatch" style={themeStyle(theme)}>
          <div className="mini-sidebar" />
          <div className="mini-content">
            <span />
            <b />
            <i />
          </div>
          <span className="theme-swatch-name">Aa</span>
        </div>
        <div className="theme-card-body">
          <div className="theme-title">
            <h3>{theme.name}</h3>
            {active.id === theme.id && <Check size={17} aria-label="Tema ativo" />}
          </div>
          <span className="theme-caption">
            {theme.appearance === "light" ? "LIGHT" : "DARK"} / {official ? "DSW OFFICIAL" : "CUSTOM THEME"}
          </span>
          <div className="theme-card-actions">
            <Button
              variant={active.id === theme.id ? "secondary" : "outline"}
              size="sm"
              onClick={() => {
                setPrefs((p) => ({ ...p, activeTheme: theme.id }));
                notify(`${theme.name} aplicado.`);
              }}
            >
              {active.id === theme.id ? "Ativo" : "Aplicar"}
            </Button>
            {!official && (
              <Button variant="ghost" size="sm" onClick={() => edit(theme)}>
                Editar
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Duplicar ${theme.name}`}
              onClick={() => edit(copyTheme(theme))}
            >
              <Copy size={15} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Exportar ${theme.name}`}
              onClick={() => exportTheme(theme)}
            >
              <Download size={15} />
            </Button>
            {!official && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Excluir ${theme.name}`}
                onClick={() => setDeleting(theme)}
              >
                <Trash2 size={15} />
              </Button>
            )}
          </div>
        </div>
      </article>
    );
  }
  const warnings = draft ? contrastWarnings(draft) : [];
  return (
    <div className="page studio-page">
      <div className="studio-heading">
        <div>
          <div className="eyebrow">PERSONALIZATION / NO TWO BUILDS ALIKE</div>
          <h1>
            THEME STUDIO<span className="accent-text">.</span>
          </h1>
          <p className="intro">A mesma máquina. Outra personalidade.</p>
        </div>
        <div className="toolbar">
          <input
            ref={file}
            type="file"
            accept=".dswtheme"
            className="theme-import-input"
            aria-label="Arquivo de tema"
            onChange={importTheme}
          />
          <Button variant="outline" onClick={() => file.current?.click()}>
            <Upload size={16} />
            Importar
          </Button>
          <Button onClick={() => edit({ ...copyTheme(active), name: "Meu tema" })}>
            <Plus size={16} />
            Criar tema
          </Button>
        </div>
      </div>
      {message && (
        <p className="notice success" role="status">
          <Check size={17} />
          {message}
        </p>
      )}
      {error && (
        <p className="notice error" role="alert">
          <AlertTriangle size={17} />
          {error}
        </p>
      )}
      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow">CURATED BY DSW</span>
            <h2>
              OFFICIAL THEMES <span className="count">06</span>
            </h2>
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              setPrefs((p) => ({ ...p, activeTheme: defaultTheme.id }));
              notify("Tema padrão Akai restaurado.");
            }}
          >
            <RotateCcw size={15} />
            Restaurar Akai
          </Button>
        </div>
        <div className="theme-grid">{officialThemes.map((t) => card(t, true))}</div>
        <p className="muted footnote">
          Temas oficiais são protegidos. Duplique um tema para criar sua própria versão.
        </p>
      </section>
      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR PERSONAL COLLECTION</span>
            <h2>
              MY THEMES <span className="count">{String(prefs.customThemes.length).padStart(2, "0")}</span>
            </h2>
          </div>
        </div>
        {prefs.customThemes.length ? (
          <div className="theme-grid">{prefs.customThemes.map((t) => card(t, false))}</div>
        ) : (
          <div className="empty-collection">
            <Palette size={25} />
            <div>
              <strong>Seu próximo tema começa aqui.</strong>
              <p>Crie do zero, duplique um oficial ou importe um arquivo .dswtheme.</p>
            </div>
          </div>
        )}
      </section>
      {draft && (
        <section ref={editorRef} className="editor" aria-label="Theme Editor">
          <div className="section-heading">
            <div>
              <span className="eyebrow">LIVE WORKBENCH</span>
              <h2>THEME EDITOR</h2>
            </div>
            <span className="badge">PRÉVIA LOCAL / NÃO SALVO</span>
          </div>
          <div className="editor-grid">
            <div className="editor-fields">
              <div className="metadata-grid">
                <label>
                  Nome
                  <Input
                    maxLength={60}
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                </label>
                <label>
                  Autor
                  <Input
                    maxLength={100}
                    value={draft.author}
                    onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                  />
                </label>
                <label>
                  Versão
                  <Input
                    value={draft.version}
                    placeholder="1.0.0"
                    onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                  />
                </label>
                <label>
                  Aparência
                  <select
                    value={draft.appearance}
                    onChange={(e) =>
                      setDraft({ ...draft, appearance: e.target.value as Theme["appearance"] })
                    }
                  >
                    <option value="dark">Escura</option>
                    <option value="light">Clara</option>
                  </select>
                </label>
              </div>
              <label>
                Descrição
                <Input
                  maxLength={500}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </label>
              <div className="color-grid">
                {tokenNames.map((key) => (
                  <label className="color-field" key={key}>
                    <span>{labels[key]}</span>
                    <div>
                      <input
                        type="color"
                        aria-label={`Cor ${labels[key]}`}
                        value={/^#[a-fA-F0-9]{6}$/.test(draft.tokens[key]) ? draft.tokens[key] : "#000000"}
                        onChange={(e) =>
                          setDraft({ ...draft, tokens: { ...draft.tokens, [key]: e.target.value } })
                        }
                      />
                      <Input
                        aria-label={`HEX ${labels[key]}`}
                        maxLength={7}
                        value={draft.tokens[key]}
                        aria-invalid={!/^#[a-fA-F0-9]{6}$/.test(draft.tokens[key])}
                        onChange={(e) =>
                          setDraft({ ...draft, tokens: { ...draft.tokens, [key]: e.target.value } })
                        }
                      />
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div className="preview-column">
              <div
                className="theme-preview"
                style={themeStyle({
                  ...draft,
                  tokens: Object.fromEntries(
                    tokenNames.map((key) => [
                      key,
                      /^#[a-fA-F0-9]{6}$/.test(draft.tokens[key]) ? draft.tokens[key] : active.tokens[key],
                    ]),
                  ) as Theme["tokens"],
                })}
              >
                <div className="eyebrow">COMPONENT PREVIEW</div>
                <h2>MAKE IT YOURS.</h2>
                <p>Clareza na pista. Personalidade no cockpit.</p>
                <div className="panel">
                  <h3>Seu espaço de trabalho</h3>
                  <p className="muted">Texto secundário sobre um painel.</p>
                  <Input placeholder="Exemplo de campo" aria-label="Campo de prévia" />
                  <div className="preview-buttons">
                    <Button>Principal</Button>
                    <Button variant="outline">Secundário</Button>
                  </div>
                </div>
                <div className="semantic-examples">
                  <span className="status-success">✓ Sucesso</span>
                  <span className="status-warning">△ Aviso</span>
                  <span className="status-error">× Erro</span>
                  <span className="status-info">ⓘ Informação</span>
                </div>
                <p className="preview-selection">Texto com cor de seleção</p>
              </div>
              <div className="contrast-report">
                <h3>Legibilidade & contraste</h3>
                {themeSchema.safeParse(draft).success ? (
                  warnings.length ? (
                    <>
                      <p className="status-warning">
                        <AlertTriangle size={16} /> Revise estas combinações:
                      </p>
                      <ul>
                        {warnings.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="status-success">Combinações verificadas com contraste adequado.</p>
                  )
                ) : (
                  <p className="status-warning">Complete os campos HEX para validar o contraste.</p>
                )}
                <p className="muted footnote">
                  Referência WCAG: 4,5:1 para texto e 3:1 para foco. Estados também usam rótulos e símbolos.
                </p>
              </div>
            </div>
          </div>
          <div className="editor-footer">
            <Button
              variant="outline"
              onClick={() => {
                setDraft(null);
                setError("");
                notify("Edição cancelada. O tema ativo foi preservado.");
              }}
            >
              Cancelar
            </Button>
            <Button variant="outline" onClick={() => exportTheme(draft)}>
              <Download size={16} />
              Exportar rascunho
            </Button>
            <Button onClick={save}>
              <Check size={16} />
              Salvar e aplicar
            </Button>
          </div>
        </section>
      )}
      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir tema?</DialogTitle>
            <DialogDescription>
              O tema “{deleting?.name}” será removido deste computador. Exporte uma cópia se quiser guardá-lo.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                setPrefs((p) => ({
                  ...p,
                  customThemes: p.customThemes.filter((t) => t.id !== deleting.id),
                  activeTheme: p.activeTheme === deleting.id ? "akai" : p.activeTheme,
                }));
                if (draft?.id === deleting.id) setDraft(null);
                setDeleting(null);
                notify("Tema excluído.");
              }}
            >
              Excluir tema
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Substituir o rascunho?</DialogTitle>
            <DialogDescription>As alterações não salvas do editor serão descartadas.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              Continuar editando
            </Button>
            <Button
              onClick={() => {
                setDraft(pending);
                setPending(null);
              }}
            >
              Substituir rascunho
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
