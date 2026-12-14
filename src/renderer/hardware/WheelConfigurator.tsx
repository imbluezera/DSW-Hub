import { useEffect, useState } from "react";
import {
  emptyWheelState,
  type WheelProfile,
  type WheelState,
  type WheelValues,
  wheelCandidate,
  wheelFields,
  wheelProfileSchema,
  wheelValuesSchema,
} from "../../shared/wheel";
import { Button } from "../components/ui/button";
import { useHardware } from "./HardwareProvider";
import "./wheel.css";

const profileKey = "dsw-hub.wheel-standard.profiles.v1";
function loadProfiles(): WheelProfile[] {
  try {
    const raw = localStorage.getItem(profileKey);
    if (!raw || raw.length > 262144) return [];
    const values: unknown = JSON.parse(raw);
    if (!Array.isArray(values) || values.length > 20) return [];
    return values.map((value) => wheelProfileSchema.parse(value));
  } catch {
    return [];
  }
}
export function WheelConfigurator() {
  const h = useHardware();
  const [state, setState] = useState(emptyWheelState);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [port, setPort] = useState("");
  const [hid, setHid] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profiles, setProfiles] = useState(loadProfiles);
  const [name, setName] = useState("");
  const [selectedProfile, setSelectedProfile] = useState("");
  const ports = h.snapshot.interfaces.filter((i) => i.transport === "serial" && wheelCandidate(i));
  const hids = h.snapshot.interfaces.filter(
    (i) => i.transport === "hid" && i.category === "game" && wheelCandidate(i),
  );
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const slow = document.hidden || !document.hasFocus();
      try {
        const value = await h.api.wheelState(slow);
        if (active) setState(value);
      } catch (cause) {
        if (active) setError(String(cause));
      }
      if (active) timer = setTimeout(() => void tick(), slow ? 3000 : 100);
    };
    void tick();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [h.api]);
  async function run(task: () => Promise<WheelState>, message = "") {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const next = await task();
      setState(next);
      setNotice(message);
      return next;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return null;
    } finally {
      setBusy(false);
    }
  }
  function changes(): WheelValues {
    const values: WheelValues = {};
    for (const [key, text] of Object.entries(draft)) {
      if (!/^-?\d+$/.test(text)) throw new Error("Preencha valores inteiros válidos.");
      if (Number(text) !== state.values[key]) values[key] = Number(text);
    }
    return wheelValuesSchema.parse(values);
  }
  async function apply() {
    try {
      const values = changes();
      const next = await run(
        () => h.api.wheelApply(values),
        "Ajustes confirmados por leitura da placa. Permanecem somente em RAM.",
      );
      if (next) setDraft({});
    } catch {
      setError("Revise os limites e altere pelo menos um valor antes de aplicar.");
    }
  }
  function store(next: WheelProfile[]) {
    localStorage.setItem(profileKey, JSON.stringify(next));
    setProfiles(next);
  }
  function saveProfile() {
    try {
      if (!state.identified || state.error || Object.keys(draft).length)
        throw new Error("Releia/aplique a configuração antes de salvar o perfil.");
      const validValues = Object.fromEntries(
        Object.entries(state.values).filter(
          ([key, value]) => wheelValuesSchema.safeParse({ [key]: value }).success,
        ),
      );
      for (const key of Object.keys(validValues)) {
        if (key.includes(".min?")) {
          const maxKey = key.replace(".min?", ".max?");
          if (validValues[key] >= validValues[maxKey]) {
            delete validValues[key];
            delete validValues[maxKey];
          }
        }
      }
      const profile = wheelProfileSchema.parse({
        schemaVersion: 1,
        firmware: "0.4.0-exp2",
        name,
        values: validValues,
      });
      if (profiles.length >= 20) throw new Error("Limite de 20 perfis locais atingido.");
      store([...profiles, profile]);
      setName("");
      setNotice(
        `Perfil salvo neste computador. ${Object.keys(state.values).length - Object.keys(validValues).length} valores fora da faixa gravável ou sem calibração válida omitidos. Reaplicação sempre manual.`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Perfil inválido.");
    }
  }
  return (
    <section className="panel wheel-configurator" aria-label="Configurador Wheel Standard">
      <div className="section-heading">
        <div>
          <span className="eyebrow">DSW / WHEEL STANDARD</span>
          <h2>CONFIGURE. TESTE. AJUSTE.</h2>
        </div>
        <span>{state.identified ? "Firmware identificado" : "Aguardando identificação CDC"}</span>
      </div>
      <p>
        0.4.0-exp2 · OpenFFBoard 1.17.1 · modo volátil. Ajustes são perdidos ao reiniciar a placa.
        Persistência (sys.save) e autocalibração (apin.autocal) indisponíveis nesta versão.
      </p>
      <p className="footnote muted">
        VID/PID 303A:4005 é experimental e compartilhado. A identidade é consultada após confirmação. Sensores
        e pinagem precisam de validação própria; canais sem sensores podem permanecer neutros.
      </p>
      <div className="device-actions">
        <label>
          CDC candidata
          <select
            aria-label="CDC Wheel Standard"
            disabled={state.connected || busy}
            value={port}
            onChange={(e) => setPort(e.target.value)}
          >
            <option value="">Selecione a interface</option>
            {ports.map((i) => (
              <option key={i.id} value={i.id}>
                {i.path} · {i.name || "USB CDC"}
              </option>
            ))}
          </select>
        </label>
        <Button
          disabled={busy || state.connected || !port || h.snapshot.sources.serial !== "ready"}
          onClick={() => void run(() => h.api.wheelConnect(port))}
        >
          Conectar Wheel Standard
        </Button>
        <Button
          variant="outline"
          disabled={busy || !state.connected}
          onClick={() =>
            void run(async () => {
              const next = await h.api.wheelDisconnect();
              setDraft({});
              return next;
            })
          }
        >
          Desconectar Wheel Standard
        </Button>
      </div>
      {!ports.length && (
        <p className="muted">
          Nenhuma CDC candidata observada. Verifique a conexão USB nativa e o estado da descoberta.
        </p>
      )}
      {(error || state.error) && (
        <p role="alert" className="status-warning">
          {error || state.error} Ajustes podem ter sido parcialmente aplicados; releia antes de salvar um
          perfil.
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {state.identified && (
        <>
          <p>{state.identity}</p>
          <div className="device-actions">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const next = await h.api.wheelRefresh();
                  setDraft({});
                  return next;
                })
              }
            >
              Reler configuração
            </Button>
            <Button
              variant="outline"
              disabled={busy || state.diagnostics["ffbdiag.encoder"]?.includes("ready=0")}
              onClick={() =>
                void run(() => h.api.wheelCenter(), "Centro definido na posição atual do encoder.")
              }
            >
              Centralizar na posição atual
            </Button>
          </div>
          <p className="footnote muted">
            Centralizar altera o zero do encoder. Ajustes são recusados pelo firmware durante atuação lógica.
            O Hub não envia habilitação de motor.
            {state.diagnostics["ffbdiag.encoder"]?.includes("ready=0")
              ? " Encoder não pronto: centralização indisponível."
              : ""}
          </p>
          <details open>
            <summary>Rotação, ganhos, filtros e canais analógicos</summary>
            {[
              { title: "Direção e ganhos do eixo", fields: wheelFields.slice(0, 10) },
              { title: "Efeitos e filtros", fields: wheelFields.slice(10, 23) },
              { title: "Canais analógicos e mapeamento HID", fields: wheelFields.slice(23, 36) },
              { title: "Calibração manual dos canais · mínimo e máximo", fields: wheelFields.slice(36) },
            ].map((group, index) => (
              <details key={group.title} open={index === 0}>
                <summary>{group.title}</summary>
                <div className="wheel-fields">
                  {group.fields.map(([key, label, min, max]) => (
                    <label key={key}>
                      {label}
                      <input
                        aria-label={label}
                        type="number"
                        step="1"
                        min={min}
                        max={max}
                        disabled={busy || state.values[key] === undefined}
                        value={draft[key] ?? state.values[key] ?? ""}
                        onChange={(e) => setDraft((old) => ({ ...old, [key]: e.target.value }))}
                      />
                      <small className="muted">
                        {min} a {max}
                        {key.startsWith("dswinput") ? " · 0–5 ADC / 6–9 ADS1115" : ""}
                        {state.values[key] < min || state.values[key] > max
                          ? " · valor atual fora da faixa SET; não será incluído em perfis"
                          : ""}
                      </small>
                    </label>
                  ))}
                </div>
              </details>
            ))}
            <Button disabled={busy || !Object.keys(draft).length} onClick={() => void apply()}>
              Aplicar ajustes em RAM
            </Button>
          </details>
          <details>
            <summary>Perfis locais · reaplicação explícita</summary>
            <p>
              Somente configurações válidas desta versão. Um perfil não inclui centralização, habilitação de
              motor ou persistência na placa.
            </p>
            <div className="device-actions">
              <label>
                Nome do perfil
                <input maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <Button disabled={busy || !name.trim()} onClick={saveProfile}>
                Salvar configuração lida
              </Button>
            </div>
            <div className="device-actions">
              <label>
                Perfil salvo
                <select
                  aria-label="Perfil salvo"
                  value={selectedProfile}
                  onChange={(e) => setSelectedProfile(e.target.value)}
                >
                  <option value="">Selecione</option>
                  {profiles.map((p, i) => (
                    <option key={i} value={String(i)}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="outline"
                disabled={busy || !profiles[Number(selectedProfile)] || selectedProfile === ""}
                onClick={() => {
                  const p = wheelProfileSchema.parse(profiles[Number(selectedProfile)]);
                  setDraft(Object.fromEntries(Object.entries(p.values).map(([k, v]) => [k, String(v)])));
                  setNotice("Perfil carregado para revisão. Use Aplicar ajustes em RAM para reaplicar.");
                }}
              >
                Revisar perfil
              </Button>
              <Button
                variant="outline"
                disabled={selectedProfile === ""}
                onClick={() => {
                  try {
                    store(profiles.filter((_, i) => String(i) !== selectedProfile));
                    setSelectedProfile("");
                  } catch {
                    setError("Não foi possível salvar os perfis locais.");
                  }
                }}
              >
                Excluir perfil selecionado
              </Button>
            </div>
          </details>
          <details open>
            <summary>Monitor de entradas HID</summary>
            <div className="device-actions">
              <label>
                Interface HID candidata · seleção manual
                <select aria-label="HID Wheel Standard" value={hid} onChange={(e) => setHid(e.target.value)}>
                  <option value="">Selecione a interface</option>
                  {hids.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name || "Joystick USB"}
                    </option>
                  ))}
                </select>
              </label>
              <Button disabled={busy || !hid} onClick={() => void run(() => h.api.wheelHid(hid))}>
                Iniciar HID Standard
              </Button>
              <Button
                variant="outline"
                disabled={busy || !state.inputAt}
                onClick={() => void run(() => h.api.wheelStopHid())}
              >
                Encerrar HID Standard
              </Button>
            </div>
            <p>{state.hid}</p>
            <p className="footnote muted">
              A associação HID/CDC é manual e não comprova identidade física comum. Confira o controle
              selecionado.
            </p>
            <p className="footnote muted">
              {state.inputAt && Date.now() - state.inputAt < 1500
                ? "Entradas recentes · valores signed16 brutos"
                : "Sem amostra recente · leitura pausada ou indisponível"}
            </p>
            <div className="wheel-axes">
              {state.axes.map((value, i) => (
                <label key={i}>
                  {["X · direção", "Y", "Z", "Rx", "Ry", "Rz", "Slider 1", "Slider 2"][i]}
                  <meter min={-32767} max={32767} value={value} />
                  <output>{value}</output>
                </label>
              ))}
            </div>
            <div className="wheel-buttons">
              {state.buttons.map((pressed, i) => (
                <span
                  key={i}
                  role="img"
                  className={pressed ? "pressed" : ""}
                  aria-label={`Botão ${i + 1}: ${pressed ? "pressionado" : "solto"}`}
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </details>
          <details open>
            <summary>Diagnóstico de firmware, encoder, PID e recursos</summary>
            <p className="footnote muted">
              CDC a cada 3 s em foco, 15 s em segundo plano. HID independente. Recursos e estado PID não
              comprovam sensor ou torque físico.
            </p>
            <dl className="wheel-diagnostics">
              {Object.entries(state.diagnostics).map(([key, value]) => (
                <div key={key}>
                  <dt>{key.replace("ffbdiag.", "")}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </details>
        </>
      )}
    </section>
  );
}
