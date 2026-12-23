export type KeyAction =
  | "left"
  | "right"
  | "jump"
  | "slash"
  | "ball"
  | "bash"
  | "flipL"
  | "flipR"
  | "plunger"
  | "nudge";

export type TouchLayout = "adventure" | "pinball";

export interface ButtonPos {
  x: number;
  y: number;
}

export interface ControlSettings {
  touchSize: number;
  touchOpacity: number;
  leftHanded: boolean;
  adventure: Record<string, ButtonPos>;
  pinball: Record<string, ButtonPos>;
  keys: Record<KeyAction, string[]>;
}

export const KEY_ACTIONS: { id: KeyAction; label: string; group: "On foot" | "Pinball" }[] = [
  { id: "left", label: "Move Left", group: "On foot" },
  { id: "right", label: "Move Right", group: "On foot" },
  { id: "jump", label: "Jump", group: "On foot" },
  { id: "slash", label: "Slash", group: "On foot" },
  { id: "ball", label: "Ball-Up", group: "On foot" },
  { id: "bash", label: "Shield Bash", group: "On foot" },
  { id: "flipL", label: "Left Flipper", group: "Pinball" },
  { id: "flipR", label: "Right Flipper", group: "Pinball" },
  { id: "plunger", label: "Plunger", group: "Pinball" },
  { id: "nudge", label: "Nudge", group: "Pinball" },
];

export const ADVENTURE_BUTTONS = ["left", "right", "jump", "slash", "ball", "bash"] as const;
export const PINBALL_BUTTONS = ["flipL", "flipR", "plunger", "nudge"] as const;

const STORAGE_KEY = "pinball-knight-controls-v1";

export const DEFAULT_KEYS: Record<KeyAction, string[]> = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  jump: ["Space"],
  slash: ["KeyZ", "KeyJ"],
  ball: ["KeyX", "KeyK", "ArrowDown", "KeyS"],
  bash: ["KeyC", "KeyL"],
  flipL: ["KeyA", "ArrowLeft", "ShiftLeft"],
  flipR: ["KeyD", "ArrowRight", "Slash"],
  plunger: ["Space", "ArrowDown", "KeyS"],
  nudge: ["ArrowUp", "KeyW", "KeyN", "ShiftRight"],
};

export function defaultAdventureButtons(leftHanded: boolean): Record<string, ButtonPos> {
  const buttons: Record<string, ButtonPos> = {
    left: { x: 13, y: 86 },
    right: { x: 34, y: 86 },
    jump: { x: 68, y: 68 },
    slash: { x: 88, y: 72 },
    ball: { x: 68, y: 88 },
    bash: { x: 88, y: 88 },
  };
  return leftHanded ? mirrorButtons(buttons) : buttons;
}

export function defaultPinballButtons(leftHanded: boolean): Record<string, ButtonPos> {
  const buttons: Record<string, ButtonPos> = {
    flipL: { x: 14, y: 84 },
    flipR: { x: 86, y: 84 },
    plunger: { x: 86, y: 66 },
    nudge: { x: 14, y: 66 },
  };
  return leftHanded ? mirrorButtons(buttons) : buttons;
}

export function mirrorButtons(buttons: Record<string, ButtonPos>): Record<string, ButtonPos> {
  const next: Record<string, ButtonPos> = {};
  for (const [id, pos] of Object.entries(buttons)) next[id] = { x: 100 - pos.x, y: pos.y };
  return next;
}

export function defaultSettings(): ControlSettings {
  return {
    touchSize: 1,
    touchOpacity: 0.82,
    leftHanded: false,
    adventure: defaultAdventureButtons(false),
    pinball: defaultPinballButtons(false),
    keys: cloneKeys(DEFAULT_KEYS),
  };
}

export function loadSettings(): ControlSettings {
  const fallback = defaultSettings();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ControlSettings>;
    return normalizeSettings(parsed, fallback);
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: ControlSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function keyLabel(code: string): string {
  const labels: Record<string, string> = {
    Space: "Space",
    ArrowLeft: "Left",
    ArrowRight: "Right",
    ArrowUp: "Up",
    ArrowDown: "Down",
    ShiftLeft: "L Shift",
    ShiftRight: "R Shift",
    Slash: "/",
  };
  if (labels[code]) return labels[code];
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  return code;
}

export function bindingLabel(codes: string[]): string {
  return codes.map(keyLabel).join(" / ");
}

function cloneKeys(keys: Record<KeyAction, string[]>): Record<KeyAction, string[]> {
  const next = {} as Record<KeyAction, string[]>;
  for (const action of KEY_ACTIONS) next[action.id] = [...keys[action.id]];
  return next;
}

function normalizeSettings(parsed: Partial<ControlSettings>, fallback: ControlSettings): ControlSettings {
  const leftHanded = Boolean(parsed.leftHanded);
  return {
    touchSize: clamp(Number(parsed.touchSize) || fallback.touchSize, 0.75, 1.4),
    touchOpacity: clamp(Number(parsed.touchOpacity) || fallback.touchOpacity, 0.25, 1),
    leftHanded,
    adventure: normalizeButtons(parsed.adventure, defaultAdventureButtons(leftHanded), ADVENTURE_BUTTONS),
    pinball: normalizeButtons(parsed.pinball, defaultPinballButtons(leftHanded), PINBALL_BUTTONS),
    keys: normalizeKeys(parsed.keys, fallback.keys),
  };
}

function normalizeButtons(
  value: Record<string, ButtonPos> | undefined,
  fallback: Record<string, ButtonPos>,
  ids: readonly string[],
): Record<string, ButtonPos> {
  const next: Record<string, ButtonPos> = {};
  for (const id of ids) {
    const pos = value?.[id];
    next[id] = {
      x: clamp(Number(pos?.x) || fallback[id].x, 6, 94),
      y: clamp(Number(pos?.y) || fallback[id].y, 8, 94),
    };
  }
  return next;
}

function normalizeKeys(
  value: Partial<Record<KeyAction, string[]>> | undefined,
  fallback: Record<KeyAction, string[]>,
): Record<KeyAction, string[]> {
  const next = cloneKeys(fallback);
  if (!value) return next;
  for (const action of KEY_ACTIONS) {
    const codes = value[action.id];
    if (Array.isArray(codes) && codes.length > 0 && codes.every((code) => typeof code === "string")) {
      next[action.id] = codes.slice(0, 4);
    }
  }
  return next;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
