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

const LEGACY_ADVENTURE: Record<string, ButtonPos> = {
  left: { x: 13, y: 86 },
  right: { x: 34, y: 86 },
  jump: { x: 68, y: 68 },
  slash: { x: 88, y: 72 },
  ball: { x: 68, y: 88 },
  bash: { x: 88, y: 88 },
};

const PREV_ADVENTURE: Record<string, ButtonPos> = {
  left: { x: 12, y: 91 },
  right: { x: 32, y: 91 },
  jump: { x: 66, y: 76 },
  slash: { x: 86, y: 91 },
  ball: { x: 54, y: 91 },
  bash: { x: 86, y: 76 },
};

const PREV2_ADVENTURE: Record<string, ButtonPos> = {
  left: { x: 11, y: 91 },
  right: { x: 32, y: 91 },
  jump: { x: 68, y: 82 },
  slash: { x: 86, y: 91 },
  ball: { x: 60, y: 91 },
  bash: { x: 88, y: 82 },
};

const LEGACY_PINBALL: Record<string, ButtonPos> = {
  flipL: { x: 14, y: 84 },
  flipR: { x: 86, y: 84 },
  plunger: { x: 86, y: 66 },
  nudge: { x: 14, y: 66 },
};

export function defaultAdventureButtons(leftHanded: boolean): Record<string, ButtonPos> {
  const buttons: Record<string, ButtonPos> = {
    left: { x: 9, y: 93.5 },
    right: { x: 25.5, y: 93.5 },
    ball: { x: 43, y: 93.5 },
    jump: { x: 58, y: 93.5 },
    slash: { x: 74, y: 93.5 },
    bash: { x: 90, y: 93.5 },
  };
  return leftHanded ? mirrorButtons(buttons) : buttons;
}

export function defaultPinballButtons(leftHanded: boolean): Record<string, ButtonPos> {
  const buttons: Record<string, ButtonPos> = {
    flipL: { x: 16, y: 91 },
    flipR: { x: 84, y: 91 },
    plunger: { x: 64, y: 81 },
    nudge: { x: 36, y: 81 },
  };
  return leftHanded ? mirrorButtons(buttons) : buttons;
}

export function viewportAdventureButtons(
  leftHanded: boolean,
  viewW: number,
  viewH: number,
): Record<string, ButtonPos> {
  const landscape = viewW > viewH && viewH < 520;
  const buttons: Record<string, ButtonPos> = landscape
    ? {
        left: { x: 7, y: 94 },
        right: { x: 16, y: 94 },
        ball: { x: 62, y: 94 },
        jump: { x: 74, y: 94 },
        bash: { x: 85, y: 94 },
        slash: { x: 95, y: 94 },
      }
    : viewW >= 900
      ? {
          left: { x: 7, y: 94 },
          right: { x: 15, y: 94 },
          ball: { x: 70, y: 94 },
          jump: { x: 78, y: 94 },
          bash: { x: 86, y: 94 },
          slash: { x: 94, y: 94 },
        }
      : defaultAdventureButtons(false);
  return leftHanded ? mirrorButtons(buttons) : buttons;
}

export function viewportPinballButtons(
  leftHanded: boolean,
  viewW: number,
  viewH: number,
): Record<string, ButtonPos> {
  const portraitDeck = viewH >= viewW && viewW < 700;
  const landscape = viewW > viewH;
  const buttons: Record<string, ButtonPos> = portraitDeck
    ? defaultPinballButtons(false)
    : landscape
      ? {
          flipL: { x: 8, y: 78 },
          flipR: { x: 92, y: 78 },
          plunger: { x: 92, y: 56 },
          nudge: { x: 8, y: 56 },
        }
      : {
          flipL: { x: 10, y: 84 },
          flipR: { x: 90, y: 84 },
          plunger: { x: 90, y: 66 },
          nudge: { x: 10, y: 66 },
        };
  return leftHanded ? mirrorButtons(buttons) : buttons;
}

export function isStockLayout(
  buttons: Record<string, ButtonPos>,
  layout: TouchLayout,
  leftHanded: boolean,
): boolean {
  const current = layout === "adventure" ? defaultAdventureButtons(leftHanded) : defaultPinballButtons(leftHanded);
  const legacy = leftHanded
    ? mirrorButtons(layout === "adventure" ? LEGACY_ADVENTURE : LEGACY_PINBALL)
    : layout === "adventure"
      ? LEGACY_ADVENTURE
      : LEGACY_PINBALL;
  const previous = layout === "adventure"
    ? (leftHanded ? mirrorButtons(PREV_ADVENTURE) : PREV_ADVENTURE)
    : null;
  const previous2 = layout === "adventure"
    ? (leftHanded ? mirrorButtons(PREV2_ADVENTURE) : PREV2_ADVENTURE)
    : null;
  return (
    sameButtons(buttons, current) ||
    sameButtons(buttons, legacy) ||
    (previous ? sameButtons(buttons, previous) : false) ||
    (previous2 ? sameButtons(buttons, previous2) : false)
  );
}

export function playButtons(
  settings: ControlSettings,
  layout: TouchLayout,
  viewW: number,
  viewH: number,
): Record<string, ButtonPos> {
  const saved = settings[layout];
  if (!isStockLayout(saved, layout, settings.leftHanded)) return saved;
  return layout === "adventure"
    ? viewportAdventureButtons(settings.leftHanded, viewW, viewH)
    : viewportPinballButtons(settings.leftHanded, viewW, viewH);
}

export function mirrorButtons(buttons: Record<string, ButtonPos>): Record<string, ButtonPos> {
  const next: Record<string, ButtonPos> = {};
  for (const [id, pos] of Object.entries(buttons)) next[id] = { x: 100 - pos.x, y: pos.y };
  return next;
}

export function defaultSettings(): ControlSettings {
  return {
    touchSize: 1,
    touchOpacity: 0.7,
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
    const next = normalizeSettings(parsed, fallback);
    if (isStockLayout(next.adventure, "adventure", next.leftHanded)) {
      next.adventure = defaultAdventureButtons(next.leftHanded);
    }
    if (isStockLayout(next.pinball, "pinball", next.leftHanded)) {
      next.pinball = defaultPinballButtons(next.leftHanded);
    }
    return next;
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

function sameButtons(a: Record<string, ButtonPos>, b: Record<string, ButtonPos>): boolean {
  const ids = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const id of ids) {
    const left = a[id];
    const right = b[id];
    if (!left || !right) return false;
    if (Math.abs(left.x - right.x) > 0.6 || Math.abs(left.y - right.y) > 0.6) return false;
  }
  return true;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
