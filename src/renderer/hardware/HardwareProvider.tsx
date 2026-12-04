import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import type { HubAPI, SerialRecord } from "../../shared/api";
import {
  emptyHardwareSnapshot,
  type HardwareCategory,
  type HardwareInterface,
  type HardwareSnapshot,
} from "../../shared/hardware";

function useHardwareState(api: HubAPI) {
  const [snapshot, setSnapshot] = useState(emptyHardwareSnapshot);
  const [selection, setSelection] = useState<Partial<Record<HardwareCategory, string>>>({});
  const [serialPath, setSerialPath] = useState<string | null>(null);
  const [records, setRecords] = useState<SerialRecord[]>([]);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const accept = useCallback(
    (next: HardwareSnapshot) =>
      setSnapshot((current) => (next.revision >= current.revision ? next : current)),
    [],
  );
  useEffect(() => {
    let active = true;
    const off = api.onEvent((event) => {
      if (!active) return;
      if (event.type === "hardware") accept(event.snapshot);
      if (event.type === "serial-state") setSerialPath(event.path);
      if (event.type === "serial")
        setRecords((current) => {
          const next = [...current.slice(-1999), event.record];
          let size = next.reduce((sum, record) => sum + record.text.length, 0);
          while (size > 512 * 1024 && next.length > 1) size -= next.shift()?.text.length ?? 0;
          return next;
        });
    });
    void api
      .hardwareState()
      .then((value) => {
        if (active) accept(value);
      })
      .catch((cause) => {
        if (active) setError(String(cause));
      });
    void api
      .state()
      .then((value) => {
        if (active) {
          setSerialPath(value.serialPath);
          setRecords(value.serialRecords);
        }
      })
      .catch((cause) => {
        if (active) setError(String(cause));
      });
    return () => {
      active = false;
      off();
    };
  }, [api, accept]);
  const perform = useCallback(async <T,>(task: () => Promise<T>) => {
    setError("");
    setNotice("");
    setPending((value) => value + 1);
    try {
      return await task();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return undefined;
    } finally {
      setPending((value) => value - 1);
    }
  }, []);
  useEffect(() => {
    if (!serialPath) return;
    const connected = snapshot.interfaces.find(
      (item) => item.transport === "serial" && item.path === serialPath,
    );
    if (connected)
      setSelection((current) =>
        current.serial === connected.id ? current : { ...current, serial: connected.id },
      );
  }, [serialPath, snapshot]);
  return {
    api,
    snapshot,
    selection,
    select: (item: HardwareInterface) =>
      setSelection((current) => ({ ...current, [item.category]: item.id })),
    selectId: (category: HardwareCategory, id: string) =>
      setSelection((current) => ({ ...current, [category]: id })),
    refresh: () => perform(async () => accept(await api.hardwareRefresh())),
    serialPath,
    records,
    setRecords,
    perform,
    busy: pending > 0,
    error,
    notice,
    setNotice,
  };
}
type State = ReturnType<typeof useHardwareState>;
const Context = createContext<State | null>(null);
export function HardwareProvider({ children, api = window.hub }: { children: ReactNode; api?: HubAPI }) {
  const state = useHardwareState(api);
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useHardware() {
  const value = useContext(Context);
  if (!value) throw new Error("HardwareProvider ausente.");
  return value;
}
