import { useEffect, useState } from "react";
import { Button } from "../components/ui/button";
import { ChromiumControllerSource, type ControllerSample } from "./controllers";
export function AxisReadout({ value, index }: { value: number; index: number }) {
  const finite = Number.isFinite(value);
  return (
    <div className="axis-readout">
      <div>
        <strong>Eixo {index}</strong>
        <output>{finite ? value.toFixed(5) : "Indisponível"}</output>
      </div>
      <meter
        aria-label={`Eixo ${index}`}
        min={-1}
        max={1}
        value={finite ? Math.max(-1, Math.min(1, value)) : 0}
      />
      {finite && Math.abs(value) > 1 && (
        <small>Valor da API fora de [-1,1]; não interpretado como eixo calibrado.</small>
      )}
    </div>
  );
}
export function ButtonReadouts({ buttons }: { buttons: ControllerSample["buttons"] }) {
  return (
    <div className="controller-buttons">
      {buttons.map((button, index) => (
        <div key={index} className={button.pressed ? "pressed" : ""}>
          <strong>B{index}</strong>
          <output>{button.value.toFixed(3)}</output>
          <small>{button.pressed ? "Pressionado" : "Solto"}</small>
        </div>
      ))}
    </div>
  );
}
export function ControllerTester() {
  const [active, setActive] = useState(false);
  const [samples, setSamples] = useState<ControllerSample[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const [error, setError] = useState("");
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!active) return;
    const source = new ChromiumControllerSource();
    let frame = 0;
    let last = 0;
    const poll = (time: number) => {
      if (time - last >= 32) {
        last = time;
        const hidden = document.hidden || !document.hasFocus();
        setPaused(hidden);
        if (!hidden) {
          try {
            setSamples(source.read());
            setError("");
          } catch (cause) {
            setError(`Leitura indisponível: ${String(cause)}`);
            setSamples([]);
          }
        }
      }
      frame = requestAnimationFrame(poll);
    };
    frame = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(frame);
  }, [active]);
  const current = samples.find((sample) => `${sample.index}:${sample.name}` === selected);
  useEffect(() => {
    if (
      active &&
      selected !== null &&
      !samples.some((sample) => `${sample.index}:${sample.name}` === selected)
    ) {
      setSelected(null);
      setLost(true);
    }
  }, [active, selected, samples]);
  return (
    <section className="panel controller-tester">
      <div className="section-heading">
        <div>
          <span className="eyebrow">INPUT ONLY / CHROMIUM GAMEPAD</span>
          <h2>TESTADOR DE CONTROLES</h2>
        </div>
        <Button
          variant={active ? "outline" : "default"}
          onClick={() => {
            setActive(!active);
            setSamples([]);
            setSelected(null);
            setLost(false);
          }}
        >
          {active ? "Encerrar leitura" : "Iniciar leitura de entradas"}
        </Button>
      </div>
      <p className="muted">
        Somente leitura. Nenhum efeito, calibração ou alteração de parâmetros. Mantenha o aplicativo em foco e
        pressione um botão no controle para permitir sua exposição pelo Chromium.
      </p>
      {error && (
        <p role="alert" className="status-error">
          {error}
        </p>
      )}
      {active && typeof navigator.getGamepads !== "function" && (
        <p>Gamepad API indisponível neste ambiente.</p>
      )}
      {active && paused && (
        <p className="mode-notice">
          Leitura pausada: traga o DSW Hub para frente. Os valores anteriores não são amostras atuais.
        </p>
      )}
      {active && !samples.length && !error && (
        <p>
          Nenhum controle exposto pelo Chromium. Isso não exclui um HID detectado acima. Ative uma entrada; se
          continuar ausente, este backend pode não suportar o dispositivo.
        </p>
      )}
      {active && samples.length > 0 && (
        <label>
          Controlador para leitura
          <select
            aria-label="Controlador para leitura"
            value={selected ?? ""}
            onChange={(event) => {
              setSelected(event.target.value || null);
              setLost(false);
            }}
          >
            <option value="">Selecione um controle</option>
            {samples.map((sample) => (
              <option key={sample.index} value={`${sample.index}:${sample.name}`}>
                {sample.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {active && lost && (
        <p>
          Controle selecionado desconectado ou não exposto. Nenhum outro dispositivo foi selecionado
          automaticamente.
        </p>
      )}
      {active && current && (
        <div className="controller-readings">
          <h3>{current.name}</h3>
          <p>
            {paused ? "Amostra pausada" : "Conectado"} · Mapping: {current.mapping || "não padronizado"} ·
            Timestamp API: {current.timestamp}
          </p>
          <div className="axis-grid">
            {current.axes.map((value, index) => (
              <AxisReadout key={index} value={value} index={index} />
            ))}
          </div>
          <ButtonReadouts buttons={current.buttons} />
          <p>
            POV / Hat:{" "}
            {current.dpad === null
              ? "não exposto separadamente por esta API; não inferido de eixos desconhecidos"
              : `D-pad do mapeamento padrão: ${current.dpad} (não é ângulo de POV bruto)`}
          </p>
          <p className="footnote muted">
            Valores são os normalizados pelo Chromium. Inteiros brutos do HID, limites físicos, nomes de
            pedais e graus não estão disponíveis. Detecção HID não garante leitura aqui.
          </p>
        </div>
      )}
    </section>
  );
}
