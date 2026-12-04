import { RefreshCw } from "lucide-react";
import type { HardwareCategory } from "../../shared/hardware";
import { Button } from "../components/ui/button";
import { useHardware } from "./HardwareProvider";
export function DeviceSelector({
  category,
  disabled = false,
  label = "Dispositivo / Porta",
}: {
  category: HardwareCategory;
  disabled?: boolean;
  label?: string;
}) {
  const h = useHardware();
  const entries = h.snapshot.interfaces.filter((item) => item.category === category);
  const selected = h.selection[category] ?? "";
  return (
    <div className="device-selector">
      <label>
        {label}
        <select
          aria-label={label}
          disabled={disabled || (category === "serial" && !!h.serialPath)}
          value={selected}
          onChange={(event) => h.selectId(category, event.target.value)}
        >
          <option value="">Selecione uma interface</option>
          {selected && !entries.some((item) => item.id === selected) && (
            <option value={selected}>Seleção anterior indisponível</option>
          )}
          {entries.map((item) => (
            <option
              key={item.id}
              value={item.id}
              disabled={!item.connected || h.snapshot.sources[item.transport] !== "ready"}
            >
              {item.transport === "serial" ? item.path : item.name || "Nome não informado"}
              {item.manufacturer ? ` · ${item.manufacturer}` : ""}
              {!item.connected
                ? " · desconectada"
                : h.snapshot.sources[item.transport] !== "ready"
                  ? " · estado indisponível"
                  : ""}
            </option>
          ))}
        </select>
      </label>
      <Button
        size="icon"
        variant="outline"
        aria-label="Atualizar dispositivos"
        disabled={h.busy}
        onClick={() => void h.refresh()}
      >
        <RefreshCw size={15} />
      </Button>
    </div>
  );
}
