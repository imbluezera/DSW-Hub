export type ControllerSample = {
  index: number;
  name: string;
  connected: boolean;
  mapping: string;
  timestamp: number;
  axes: number[];
  buttons: { value: number; pressed: boolean; touched: boolean }[];
  dpad: string | null;
};
export interface ControllerReadSource {
  readonly id: string;
  read(): ControllerSample[];
}
export function sampleGamepad(pad: Gamepad): ControllerSample {
  const directions =
    pad.mapping === "standard" && pad.buttons.length >= 16
      ? ["Cima", "Baixo", "Esquerda", "Direita"].filter((_, index) => pad.buttons[index + 12]?.pressed)
      : null;
  return {
    index: pad.index,
    name: pad.id,
    connected: pad.connected,
    mapping: pad.mapping,
    timestamp: pad.timestamp,
    axes: [...pad.axes].slice(0, 128),
    buttons: [...pad.buttons]
      .slice(0, 256)
      .map((button) => ({ value: button.value, pressed: button.pressed, touched: button.touched })),
    dpad: directions ? directions.join(" + ") || "Neutro" : null,
  };
}
export class ChromiumControllerSource implements ControllerReadSource {
  readonly id = "chromium-gamepad";
  read() {
    return [...navigator.getGamepads()].filter((pad): pad is Gamepad => !!pad?.connected).map(sampleGamepad);
  }
}
