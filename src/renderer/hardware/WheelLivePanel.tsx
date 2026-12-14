import { useEffect, useRef, useState } from "react";
import type { WheelState } from "../../shared/wheel";
import { Button } from "../components/ui/button";

type Props = {
  state: WheelState;
  draft: Record<string, string>;
  busy: boolean;
  edit: (key: string, value: string) => void;
  center: () => void;
  apply: () => void;
};
const axisNames = ["Y", "Z", "Rx", "Ry", "Rz", "Slider 1", "Slider 2"];
export function WheelLivePanel({ state, draft, busy, edit, center, apply }: Props) {
  const [limitEditor, setLimitEditor] = useState<string | null>(null);
  const limitInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (limitEditor) limitInput.current?.focus();
  }, [limitEditor]);
  const fresh = state.connected && state.inputAt !== null && Date.now() - state.inputAt < 1500;
  const encoderReady = state.diagnostics["ffbdiag.encoder"]?.includes("ready=1") ?? false;
  const degrees = state.values["axis.degrees"];
  const validRange = Number.isInteger(degrees) && degrees >= 90 && degrees <= 2160;
  const steeringLive = fresh && encoderReady && validRange && state.axes.length === 8;
  // Standard HID X is the already inverted/scaled steering position, not raw encoder counts.
  const angle = steeringLive ? (Math.max(-1, Math.min(1, state.axes[0] / 32767)) * degrees) / 2 : 0;
  const rotation = draft["axis.degrees"] ?? String(degrees ?? "");
  const dirty = Object.entries(draft).some(([key, value]) => value !== String(state.values[key]));
  return (
    <div className="wheel-live-layout">
      <section className="wheel-steering-panel" aria-label="Visualização da direção">
        <div className="wheel-panel-heading">
          <div>
            <span className="eyebrow">01 / STEERING</span>
            <h3>NAS SUAS MÃOS.</h3>
          </div>
          <span className={steeringLive ? "status-success" : "muted"}>
            {steeringLive ? "Ao vivo" : "Sem leitura de direção"}
          </span>
        </div>
        <div className="wheel-angle">
          <output aria-label="Ângulo calculado da direção">
            {steeringLive ? `${angle.toFixed(1)}°` : "—"}
          </output>
          <span>
            {steeringLive
              ? "Calculado de X HID × rotação / 2"
              : !encoderReady
                ? "Encoder não pronto"
                : "Inicie a leitura HID"}
          </span>
        </div>
        <div className={`wheel-art-stage ${steeringLive ? "" : "is-idle"}`}>
          <div className="wheel-center-mark" />
          <svg
            className="wheel-live-art"
            viewBox="0 0 300 300"
            role="img"
            aria-label="Volante acompanha a direção HID"
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <title>Volante DSW · visualização de entrada</title>
            <circle className="wheel-rim" cx="150" cy="150" r="119" />
            <circle className="wheel-rim-detail" cx="150" cy="150" r="119" />
            <path
              className="wheel-spokes"
              d="M47 124 122 132 141 149 130 167 49 158ZM253 124 178 132 159 149 170 167 251 158ZM135 167 165 167 174 257 126 257Z"
            />
            <circle className="wheel-hub" cx="150" cy="150" r="35" />
            <circle className="wheel-bolt" cx="150" cy="123" r="3" />
            <circle className="wheel-bolt" cx="127" cy="163" r="3" />
            <circle className="wheel-bolt" cx="173" cy="163" r="3" />
            <path className="wheel-stripe" d="M143 17H157V42H143Z" />
            <text x="150" y="155" textAnchor="middle" className="wheel-hub-wordmark">
              DSW
            </text>
          </svg>
        </div>
        <div className="wheel-rotation-controls">
          <div className="wheel-panel-heading">
            <label htmlFor="wheel-rotation-number">Rotação máxima</label>
            <Button variant="outline" size="sm" disabled={busy || !encoderReady} onClick={center}>
              Centralizar na posição atual
            </Button>
          </div>
          <div className="wheel-range-row">
            <span>90°</span>
            <input
              aria-label="Barra de rotação máxima"
              type="range"
              min="90"
              max="2160"
              step="1"
              value={Number(rotation) || 90}
              disabled={busy}
              onChange={(e) => edit("axis.degrees", e.target.value)}
            />
            <input
              id="wheel-rotation-number"
              aria-label="Rotação (°)"
              type="number"
              min="90"
              max="2160"
              step="1"
              value={rotation}
              disabled={busy}
              onChange={(e) => edit("axis.degrees", e.target.value)}
            />
          </div>
          <div className="wheel-presets">
            {[360, 540, 720, 900, 1080].map((value) => (
              <button
                key={value}
                type="button"
                disabled={busy}
                aria-pressed={Number(rotation) === value}
                onClick={() => edit("axis.degrees", String(value))}
              >
                {value}°
              </button>
            ))}
          </div>
          <p className="footnote muted">
            Faixa até 2160°. Alterações ficam no rascunho até aplicar. A visualização usa a rotação confirmada
            na placa.
          </p>
        </div>
      </section>
      <section className="wheel-analog-panel" aria-label="Eixos analógicos configuráveis">
        <div className="wheel-panel-heading">
          <div>
            <span className="eyebrow">02 / ANALOG INPUTS</span>
            <h3>CADA EIXO. SEU AJUSTE.</h3>
          </div>
          <span className="wheel-channel-count">07 SLOTS</span>
        </div>
        <p className="footnote muted">
          Mapeie os sete eixos auxiliares. Min e Máx editam os limites do canal de origem; não capturam
          valores HID como amostras brutas.
        </p>
        <div className="wheel-analog-rows">
          {axisNames.map((name, slot) => {
            const mapKey = `dswinput.map?${slot}`;
            const committedChannel = state.values[mapKey];
            const channel = Number(draft[mapKey] ?? committedChannel);
            const validChannel = Number.isInteger(channel) && channel >= 0 && channel < 10;
            const source = channel < 6 ? "apin" : "adsAnalog";
            const sourceIndex = channel < 6 ? channel : channel - 6;
            const keys = [`${source}.min?${sourceIndex}`, `${source}.max?${sourceIndex}`];
            const low = Number(draft[keys[0]] ?? state.values[keys[0]]);
            const high = Number(draft[keys[1]] ?? state.values[keys[1]]);
            const calibrated = Number.isFinite(low) && Number.isFinite(high) && low < high;
            const live = fresh && state.axes.length === 8;
            const value = live ? state.axes[slot + 1] : null;
            const mappingPending = channel !== committedChannel;
            return (
              <article className="wheel-analog-row" key={name}>
                <div className="wheel-axis-heading">
                  <strong>{name}</strong>
                  <output aria-label={`Valor HID ${name}`}>{value === null ? "Sem amostra" : value}</output>
                </div>
                <meter
                  className={`wheel-input-track ${live ? "" : "is-stale"}`}
                  aria-label={`Entrada ${name}`}
                  min={-32767}
                  max={32767}
                  value={value ?? -32767}
                  aria-valuetext={value === null ? "Sem amostra recente" : `${value} signed16`}
                />
                <div className="wheel-axis-settings">
                  <select
                    aria-label={`Canal do eixo ${name}`}
                    value={validChannel ? channel : ""}
                    disabled={busy}
                    onChange={(e) => edit(mapKey, e.target.value)}
                  >
                    <option value="" disabled>
                      Sem mapa
                    </option>
                    {Array.from({ length: 10 }, (_, i) => (
                      <option key={i} value={i}>
                        {i < 6 ? `ADC ${i}` : `ADS1115 ${i - 6}`}
                      </option>
                    ))}
                  </select>
                  <div className="wheel-limit-buttons">
                    {keys.map((key, edge) => (
                      <button
                        type="button"
                        key={key}
                        aria-label={`Editar ${edge === 0 ? "mínimo" : "máximo"} de ${name}`}
                        aria-expanded={limitEditor === `${slot}:${key}`}
                        disabled={busy || !validChannel || state.values[key] === undefined}
                        onClick={() =>
                          setLimitEditor(limitEditor === `${slot}:${key}` ? null : `${slot}:${key}`)
                        }
                      >
                        <span>{edge === 0 ? "Min" : "Máx"}</span>
                        <b>{draft[key] ?? state.values[key] ?? "—"}</b>
                      </button>
                    ))}
                  </div>
                </div>
                {keys.map(
                  (key, edge) =>
                    limitEditor === `${slot}:${key}` && (
                      <label className="wheel-limit-editor" key={key}>
                        {edge === 0 ? "Mínimo" : "Máximo"} · {source === "apin" ? "ADC" : "ADS1115"}{" "}
                        {sourceIndex}
                        <input
                          ref={limitInput}
                          aria-label={`${edge === 0 ? "Mínimo" : "Máximo"} do eixo ${name}`}
                          type="number"
                          step="1"
                          min="-32767"
                          max="32767"
                          value={draft[key] ?? state.values[key] ?? ""}
                          disabled={busy}
                          onChange={(e) => edit(key, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape" || e.key === "Enter") {
                              setLimitEditor(null);
                              const parent = e.currentTarget.closest("article");
                              const button = parent?.querySelector<HTMLButtonElement>(
                                `button[aria-expanded="true"]`,
                              );
                              button?.focus();
                            }
                          }}
                        />
                      </label>
                    ),
                )}
                {(!calibrated || mappingPending || !live) && (
                  <small className="muted">
                    {mappingPending
                      ? "Mapa pendente · barra ainda mostra o mapa da placa"
                      : !calibrated
                        ? "Limites sem calibração válida"
                        : "Leitura pausada"}
                  </small>
                )}
              </article>
            );
          })}
        </div>
        <div className="wheel-live-apply">
          <span className="footnote muted">
            {dirty ? "Alterações pendentes · somente RAM" : "Configuração lida da placa"}
          </span>
          <Button disabled={busy || !dirty} onClick={apply}>
            Aplicar ajustes em RAM
          </Button>
        </div>
      </section>
    </div>
  );
}
