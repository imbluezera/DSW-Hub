import { Copy, Radio, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { type HardwareCategory, hardwareCategoryLabels, hardwareCounts, hexId } from "../../shared/hardware";
import { Button } from "../components/ui/button";
import { ControllerTester } from "../hardware/ControllerTester";
import { Feedback } from "../hardware/Feedback";
import { useHardware } from "../hardware/HardwareProvider";
import { WheelConfigurator } from "../hardware/WheelConfigurator";
export function DeviceCenter() {
  const h = useHardware();
  const [filter, setFilter] = useState<HardwareCategory | "all">("all");
  const [sensitive, setSensitive] = useState(false);
  const counts = hardwareCounts(h.snapshot);
  const states = Object.values(h.snapshot.sources);
  const label = !h.snapshot.observedAt
    ? "Iniciando descoberta"
    : states.every((state) => state === "error")
      ? "Monitoramento indisponível"
      : states.some((state) => state === "error")
        ? "Monitoramento parcial"
        : "Monitoramento ativo";
  const filtered = h.snapshot.interfaces.filter((item) => filter === "all" || item.category === filter);
  const groups = [...new Set(filtered.map((item) => item.groupId))].map((groupId) =>
    filtered.filter((item) => item.groupId === groupId),
  );
  return (
    <div className="page device-center">
      <div className="technical-heading">
        <div>
          <span className="eyebrow">WORKSPACE / DEVICE CENTER</span>
          <h1>SEU HARDWARE. SEU CONTROLE.</h1>
        </div>
        <Button variant="outline" disabled={h.busy} onClick={() => void h.refresh()}>
          <RefreshCw size={16} />
          Atualizar dispositivos
        </Button>
      </div>
      <div className="hardware-monitor">
        <Radio size={16} />
        <strong>{label}</strong>
        <span>Consulta passiva a cada 2,5 s</span>
      </div>
      <Feedback />
      <WheelConfigurator />
      <div className="hardware-counts">
        {(Object.keys(counts) as HardwareCategory[]).map((category) => (
          <button
            type="button"
            className={filter === category ? "selected" : ""}
            key={category}
            onClick={() => setFilter(category)}
          >
            <span>{hardwareCategoryLabels[category]}</span>
            <strong>{counts[category]}</strong>
            <small>interfaces conectadas observadas</small>
          </button>
        ))}
      </div>
      <p className="footnote muted">
        Interfaces não são necessariamente aparelhos distintos. Correlação só usa descritores de série/VID/PID
        ou endereço USB; não identifica firmware nem confirma compatibilidade.
      </p>
      <div className="device-actions">
        <label>
          Filtrar interfaces
          <select
            aria-label="Filtrar interfaces"
            value={filter}
            onChange={(event) => setFilter(event.target.value as typeof filter)}
          >
            <option value="all">Todas as categorias</option>
            {(Object.keys(counts) as HardwareCategory[]).map((category) => (
              <option key={category} value={category}>
                {hardwareCategoryLabels[category]}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-check">
          <input
            type="checkbox"
            checked={sensitive}
            onChange={(event) => setSensitive(event.target.checked)}
          />
          Mostrar/incluir identificadores sensíveis
        </label>
        <Button
          variant="outline"
          onClick={() =>
            void h.perform(async () => {
              await h.api.copyHardwareDiagnostics(sensitive);
              h.setNotice(
                sensitive
                  ? "Diagnóstico com identificadores copiado. Revise antes de compartilhar."
                  : "Diagnóstico copiado com identificadores ocultos.",
              );
            })
          }
        >
          <Copy size={15} />
          Copiar diagnóstico
        </Button>
      </div>
      {h.snapshot.warnings.length > 0 && (
        <div className="notice" role="alert">
          <div>
            <strong>Algumas fontes estão indisponíveis.</strong>
            <p>
              Uma falha de enumeração não significa que os dispositivos foram desconectados. Tente atualizar.
            </p>
            {sensitive && h.snapshot.warnings.map((warning) => <p key={warning}>{warning}</p>)}
          </div>
        </div>
      )}
      <div className="device-list">
        {groups.map((group) => (
          <section key={group[0].groupId} className="panel device-group">
            {group.length > 1 && (
              <p className="eyebrow">
                {group.length} INTERFACES CORRELACIONADAS ·{" "}
                {group[0].grouping === "usb-address" ? "MESMO ENDEREÇO USB" : "DESCRITORES DE SÉRIE"}
              </p>
            )}
            {group.map((item) => (
              <article key={item.id} className="device-card">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">
                      {hardwareCategoryLabels[item.category]} / {item.transport.toUpperCase()}
                    </span>
                    <h2>
                      {item.name || (item.transport === "serial" ? item.path : "Produto não informado")}
                    </h2>
                  </div>
                  <span
                    className={
                      h.snapshot.sources[item.transport] !== "ready"
                        ? "status-warning"
                        : item.connected
                          ? "status-success"
                          : "muted"
                    }
                  >
                    {h.snapshot.sources[item.transport] !== "ready"
                      ? "Estado indisponível"
                      : item.connected
                        ? "Conectado"
                        : "Desconectado"}
                  </span>
                </div>
                <dl className="device-metadata">
                  <div>
                    <dt>Fabricante</dt>
                    <dd>{item.manufacturer || "Não informado"}</dd>
                  </div>
                  <div>
                    <dt>VID / PID</dt>
                    <dd>
                      {hexId(item.vendorId)} / {hexId(item.productId)}
                    </dd>
                  </div>
                  {item.transport === "serial" && (
                    <div>
                      <dt>Porta COM</dt>
                      <dd>{item.path}</dd>
                    </div>
                  )}
                  {item.usagePage !== undefined && (
                    <div>
                      <dt>Usage Page / ID</dt>
                      <dd>
                        {hexId(item.usagePage)} / {hexId(item.usage)}
                      </dd>
                    </div>
                  )}
                  {item.interfaceNumber !== undefined && (
                    <div>
                      <dt>Interface</dt>
                      <dd>{item.interfaceNumber}</dd>
                    </div>
                  )}
                </dl>
                {sensitive && (
                  <details>
                    <summary>Identificadores de diagnóstico</summary>
                    <pre>
                      {JSON.stringify(
                        {
                          id: item.id,
                          group: item.groupId,
                          path: item.path,
                          serialNumber: item.serialNumber,
                          pnpId: item.pnpId,
                        },
                        null,
                        2,
                      )}
                    </pre>
                  </details>
                )}
                {item.connected &&
                  h.snapshot.sources[item.transport] === "ready" &&
                  item.category === "serial" && (
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/tools/serial" onClick={() => h.select(item)}>
                        Usar {item.path} no Serial Monitor
                      </Link>
                    </Button>
                  )}
                {item.category === "programmer" && (
                  <p className="footnote muted">
                    Identificação declarada pelo descritor. Nenhum adaptador de gravação foi validado.
                  </p>
                )}
              </article>
            ))}
          </section>
        ))}
      </div>
      {!filtered.length && (
        <div className="empty-state compact">
          <h2>NENHUMA INTERFACE NESTA CATEGORIA.</h2>
          <p>
            {h.snapshot.observedAt
              ? "Nenhum resultado disponível para este filtro. Verifique também o estado das fontes de descoberta."
              : "A descoberta está iniciando. Use Atualizar se necessário."}
          </p>
        </div>
      )}
      <ControllerTester />
    </div>
  );
}
