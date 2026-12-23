import { image, type AssetName } from "./assets";

export type SkinId = "crimson" | "gold" | "obsidian" | "frost";

export interface SkinDef {
  id: SkinId;
  name: string;
  unlockWorld: 0 | 1 | 2 | 3;
  swatch: string;
}

export const SKINS: SkinDef[] = [
  { id: "crimson", name: "CLASSIC CRIMSON", unlockWorld: 0, swatch: "#b4233a" },
  { id: "gold", name: "GOLD PALADIN", unlockWorld: 1, swatch: "#f0c040" },
  { id: "obsidian", name: "OBSIDIAN FORGE", unlockWorld: 2, swatch: "#6a2d9b" },
  { id: "frost", name: "FROST KNIGHT", unlockWorld: 3, swatch: "#7ad7ff" },
];

const STORAGE_KEY = "pinball-knight-skins-v1";
const KNIGHT_ASSETS = new Set<AssetName>([
  "knight_run.png",
  "knight_run_1.png",
  "knight_run_2.png",
  "knight_run_3.png",
  "knight_run_4.png",
  "knight_slash.png",
  "knight_swing_1.png",
  "knight_swing_2.png",
  "knight_swing_3.png",
  "knight_ball.png",
]);

interface SkinSave {
  selected: SkinId;
  unlocked: SkinId[];
}

const cache = new Map<string, HTMLCanvasElement>();
let selected: SkinId = "crimson";
let unlocked = new Set<SkinId>(["crimson"]);

export function loadSkins(): void {
  selected = "crimson";
  unlocked = new Set<SkinId>(["crimson"]);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<SkinSave>;
    if (Array.isArray(parsed.unlocked)) {
      for (const id of parsed.unlocked) {
        if (isSkinId(id)) unlocked.add(id);
      }
    }
    if (isSkinId(parsed.selected) && unlocked.has(parsed.selected)) selected = parsed.selected;
  } catch {
    selected = "crimson";
  }
}

export function saveSkins(): void {
  const data: SkinSave = { selected, unlocked: [...unlocked] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function currentSkin(): SkinId {
  return selected;
}

export function unlockedSkins(): SkinId[] {
  return SKINS.map((skin) => skin.id).filter((id) => unlocked.has(id));
}

export function isSkinUnlocked(id: SkinId): boolean {
  return unlocked.has(id);
}

export function skinDef(id: SkinId): SkinDef {
  return SKINS.find((skin) => skin.id === id) ?? SKINS[0];
}

export function selectSkin(id: SkinId): boolean {
  if (!unlocked.has(id)) return false;
  selected = id;
  saveSkins();
  return true;
}

export function cycleSkin(dir: number): SkinId {
  const open = unlockedSkins();
  const index = Math.max(0, open.indexOf(selected));
  const next = open[(index + dir + open.length) % open.length] ?? "crimson";
  selectSkin(next);
  return next;
}

export function unlockSkinForWorld(world: 1 | 2 | 3): SkinId | null {
  const skin = SKINS.find((item) => item.unlockWorld === world);
  if (!skin || unlocked.has(skin.id)) return null;
  unlocked.add(skin.id);
  saveSkins();
  return skin.id;
}

export function knightImage(name: AssetName): CanvasImageSource {
  if (selected === "crimson" || !KNIGHT_ASSETS.has(name)) return image(name);
  const key = `${selected}:${name}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const made = recolorKnight(image(name), selected);
  cache.set(key, made);
  return made;
}

export function isKnightAsset(name: AssetName): boolean {
  return KNIGHT_ASSETS.has(name);
}

function isSkinId(value: unknown): value is SkinId {
  return value === "crimson" || value === "gold" || value === "obsidian" || value === "frost";
}

function recolorKnight(img: HTMLImageElement, skin: SkinId): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 16) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (!isArmorPixel(r, g, b)) continue;
    const [nr, ng, nb] = remapArmor(r, g, b, skin);
    data[i] = nr;
    data[i + 1] = ng;
    data[i + 2] = nb;
  }
  ctx.putImageData(frame, 0, 0);
  return canvas;
}

function isArmorPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max < 36) return false;
  const sat = max === 0 ? 0 : (max - min) / max;
  if (sat < 0.16) return false;
  if (r > 150 && g > 110 && b < 110) return false;
  const crimson = r > 70 && r >= g + 18 && r >= b - 8;
  const purple = r > 40 && b > 40 && b >= g + 12 && r >= g + 8;
  return crimson || purple;
}

function remapArmor(r: number, g: number, b: number, skin: SkinId): [number, number, number] {
  const lum = (0.3 * r + 0.5 * g + 0.2 * b) / 255;
  if (skin === "gold") {
    return [
      clampByte(210 * lum + 40),
      clampByte(150 * lum + 28),
      clampByte(36 * lum + 8),
    ];
  }
  if (skin === "obsidian") {
    return [
      clampByte(70 * lum + 18),
      clampByte(28 * lum + 8),
      clampByte(92 * lum + 22),
    ];
  }
  return [
    clampByte(70 * lum + 24),
    clampByte(170 * lum + 40),
    clampByte(230 * lum + 50),
  ];
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}
