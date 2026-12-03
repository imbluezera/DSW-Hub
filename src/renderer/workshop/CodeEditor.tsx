import Editor, { loader, type OnMount } from "@monaco-editor/react";
import * as monaco from "monaco-editor/editor/editor.api";
import "monaco-editor/editor/browser/coreCommands";
import "monaco-editor/editor/contrib/find/browser/findController";
import "monaco-editor/editor/contrib/clipboard/browser/clipboard";
import "monaco-editor/editor/contrib/comment/browser/comment";
import "monaco-editor/editor/contrib/contextmenu/browser/contextmenu";
import { useEffect, useRef } from "react";
import "monaco-editor/languages/definitions/cpp/register";
import "monaco-editor/languages/definitions/markdown/register";
import "monaco-editor/languages/definitions/ini/register";
import "monaco-editor/languages/definitions/yaml/register";
import "monaco-editor/languages/definitions/shell/register";
import EditorWorker from "monaco-editor/editor/editor.worker?worker&inline";
import JsonWorker from "monaco-editor/language/json/json.worker?worker&inline";
import { jsonDefaults } from "monaco-editor/languages/features/json/register";
import { useTheme } from "../themes/provider";
import { useWorkshop } from "./WorkshopProvider";

globalThis.MonacoEnvironment = {
  getWorker: (_id, label) => (label === "json" ? new JsonWorker() : new EditorWorker()),
};
loader.config({ monaco });
jsonDefaults.setDiagnosticsOptions({
  validate: true,
  allowComments: true,
  enableSchemaRequest: false,
  schemas: [],
});
export function languageFor(path: string) {
  if (/\.(ino|c|cpp|cc|cxx|h|hpp|s)$/i.test(path)) return "cpp";
  if (/\.json$/i.test(path)) return "json";
  if (/\.md$/i.test(path)) return "markdown";
  if (/\.ya?ml$/i.test(path)) return "yaml";
  if (/Makefile$|CMakeLists\.txt$|\.cmake$/i.test(path)) return "shell";
  if (/\.(ini|cfg|conf|properties)$/i.test(path)) return "ini";
  return "plaintext";
}
export function CodeEditor({ onReady }: { onReady: (editor: monaco.editor.IStandaloneCodeEditor) => void }) {
  const { active } = useTheme();
  const { project, tabs, activeFile, editText, busy, lastBuild } = useWorkshop();
  const instance = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const tab = tabs.find((item) => item.path === activeFile);
  const themeId = "dsw-workshop";
  useEffect(() => {
    const t = active.tokens;
    const hex = (color: string) => color.slice(1);
    monaco.editor.defineTheme(themeId, {
      base: active.appearance === "light" ? "vs" : "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: hex(t.mutedForeground) },
        { token: "keyword", foreground: hex(t.accent) },
        { token: "string", foreground: hex(t.success) },
        { token: "number", foreground: hex(t.warning) },
        { token: "type", foreground: hex(t.info) },
      ],
      colors: {
        "editor.background": t.background,
        "editor.foreground": t.foreground,
        "editorLineNumber.foreground": t.mutedForeground,
        "editorLineNumber.activeForeground": t.accent,
        "editorCursor.foreground": t.accent,
        "editor.selectionBackground": t.selection,
        "editor.inactiveSelectionBackground": t.selection,
        "editor.lineHighlightBackground": t.surface,
        "editorIndentGuide.background1": t.border,
        "editorWidget.background": t.elevated,
        "editorWidget.foreground": t.foreground,
        "editorWidget.border": t.border,
        "input.background": t.input,
        "input.foreground": t.foreground,
        "input.border": t.border,
        focusBorder: t.focusRing,
        "editorError.foreground": t.error,
        "editorWarning.foreground": t.warning,
        "editorInfo.foreground": t.info,
        "scrollbarSlider.background": t.border,
        "editorGutter.background": t.background,
        "editor.findMatchBackground": t.selection,
        "editor.findMatchHighlightBackground": t.hover,
      },
    });
    monaco.editor.setTheme(themeId);
  }, [active]);
  useEffect(() => {
    const model = instance.current?.getModel();
    if (!model) return;
    monaco.editor.setModelMarkers(
      model,
      "dsw-build",
      (lastBuild?.diagnostics ?? [])
        .filter((d) => d.file === activeFile)
        .map((d) => ({
          severity: d.severity === "error" ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
          startLineNumber: d.line ?? 1,
          endLineNumber: d.line ?? 1,
          startColumn: d.column ?? 1,
          endColumn: (d.column ?? 1) + 1,
          message: d.message,
        })),
    );
  }, [lastBuild, activeFile]);
  const mount: OnMount = (editor) => {
    instance.current = editor;
    onReady(editor);
  };
  if (!tab || !project)
    return (
      <div className="editor-empty">
        <span className="eyebrow">DSW WORKSHOP / SOURCE FIRST</span>
        <h2>ABRA SUA PRÓXIMA IDEIA.</h2>
        <p>
          Crie um sketch Blink ou abra uma pasta local.
          <br />
          Arquivos podem ser inspecionados sem confiar no workspace.
        </p>
        <small>Monaco Editor · C/C++ · Arduino · JSON · Markdown · Config</small>
      </div>
    );
  return (
    <Editor
      height="100%"
      path={`dsw://${project.id}/${tab.path}`}
      language={languageFor(tab.path)}
      value={tab.text}
      theme={themeId}
      onMount={mount}
      onChange={(value) => editText(tab.path, value ?? "")}
      saveViewState
      keepCurrentModel
      options={{
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 13,
        lineNumbers: "on",
        minimap: { enabled: false },
        automaticLayout: true,
        editContext: false,
        scrollBeyondLastLine: false,
        wordWrap: "off",
        readOnly: busy,
        quickSuggestions: false,
        suggestOnTriggerCharacters: false,
        wordBasedSuggestions: "off",
        parameterHints: { enabled: false },
        stickyScroll: { enabled: false },
        padding: { top: 16 },
        tabSize: 2,
        renderWhitespace: "selection",
        ariaLabel: `Código ${tab.path}`,
        unicodeHighlight: { ambiguousCharacters: false },
      }}
      loading={<div className="editor-empty">Carregando Monaco local…</div>}
    />
  );
}
