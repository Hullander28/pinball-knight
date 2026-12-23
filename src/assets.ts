export const ASSET_FILES = [
  "bg_castle_ramparts.jpg",
  "bg_lava_forge.jpg",
  "bg_frozen_crypt.jpg",
  "tile_stone.jpg",
  "tile_wood.jpg",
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
  "enemy_skeleton.png",
  "enemy_skeleton_1.png",
  "enemy_skeleton_2.png",
  "enemy_goblin.png",
  "enemy_goblin_1.png",
  "enemy_goblin_2.png",
  "boss_skeleton_king.png",
  "boss_goblin_king.png",
  "boss_magma_golem.png",
  "coin.png",
  "chest.png",
  "bumper_mushroom.png",
  "playfield_courtyard.jpg",
  "playfield_lava_forge.jpg",
  "playfield_frozen_crypt.jpg",
] as const;

export type AssetName = (typeof ASSET_FILES)[number];

interface ContentBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const images = new Map<AssetName, HTMLImageElement>();
const boxes = new Map<AssetName, ContentBox>();
let stonePattern: CanvasPattern | null = null;
let woodPattern: CanvasPattern | null = null;
let ready = false;
let knightSource: ((name: AssetName) => CanvasImageSource) | null = null;

export function setKnightSource(source: (name: AssetName) => CanvasImageSource): void {
  knightSource = source;
}

function assetUrl(name: AssetName): string {
  const base = import.meta.env.BASE_URL || "./";
  const root = new URL(base.endsWith("/") || base === "./" ? base : `${base}/`, document.baseURI);
  return new URL(`assets/${name}`, root).href;
}

function loadImage(name: AssetName): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (img.naturalWidth < 2 || img.naturalHeight < 2) {
        reject(new Error(`Asset decoded empty: ${name}`));
        return;
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load asset: ${name}`));
    img.src = assetUrl(name);
  });
}

export async function loadAssets(
  onProgress?: (loaded: number, total: number) => void,
): Promise<void> {
  let loaded = 0;
  const total = ASSET_FILES.length;
  await Promise.all(
    ASSET_FILES.map(async (name) => {
      const img = await loadImage(name);
      images.set(name, img);
      boxes.set(name, measureContent(img));
      loaded += 1;
      onProgress?.(loaded, total);
    }),
  );

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  stonePattern = ctx.createPattern(image("tile_stone.jpg"), "repeat");
  woodPattern = ctx.createPattern(image("tile_wood.jpg"), "repeat");
  if (!stonePattern || !woodPattern) throw new Error("Failed to create tile patterns");
  ready = true;
}

export function assetsReady(): boolean {
  return ready;
}

export function image(name: AssetName): HTMLImageElement {
  const img = images.get(name);
  if (!img) throw new Error(`Asset not loaded: ${name}`);
  return img;
}

export function stoneFill(): CanvasPattern {
  if (!stonePattern) throw new Error("Stone pattern not ready");
  return stonePattern;
}

export function woodFill(): CanvasPattern {
  if (!woodPattern) throw new Error("Wood pattern not ready");
  return woodPattern;
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  name: AssetName,
  x: number,
  y: number,
  height: number,
  opts: {
    flip?: boolean;
    anchor?: "feet" | "center";
    rotation?: number;
    scaleX?: number;
    scaleY?: number;
    alpha?: number;
    scaleRef?: AssetName;
    flash?: number;
  } = {},
): void {
  const source = spriteSource(name);
  const size = sourceSize(source);
  ctx.save();
  ctx.translate(x, y);
  if (opts.rotation) ctx.rotate(opts.rotation);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  if (opts.flash && opts.flash > 0) ctx.filter = `brightness(${1 + opts.flash * 6})`;

  if (opts.scaleRef && opts.anchor !== "center") {
    const ref = contentBox(opts.scaleRef);
    const box = contentBox(name);
    const scale = (height / Math.max(1, ref.h)) * (opts.scaleY ?? 1);
    const dw = size.w * scale * (opts.scaleX ?? 1);
    const dh = size.h * scale;
    const contentBottom = (box.y + box.h) * scale;
    const contentMid = (box.x + box.w / 2) * scale * (opts.scaleX ?? 1);
    ctx.drawImage(source, -contentMid, -contentBottom, dw, dh);
  } else {
    const aspect = size.w / size.h;
    const h = height * (opts.scaleY ?? 1);
    const w = h * aspect * (opts.scaleX ?? 1);
    const dy = opts.anchor === "center" ? -h / 2 : -h;
    ctx.drawImage(source, -w / 2, dy, w, h);
  }
  ctx.restore();
}

function spriteSource(name: AssetName): CanvasImageSource {
  return knightSource ? knightSource(name) : image(name);
}

function sourceSize(source: CanvasImageSource): { w: number; h: number } {
  if (source instanceof HTMLImageElement) return { w: source.naturalWidth, h: source.naturalHeight };
  if (source instanceof HTMLCanvasElement) return { w: source.width, h: source.height };
  return { w: 1, h: 1 };
}

function contentBox(name: AssetName): ContentBox {
  return boxes.get(name) ?? { x: 0, y: 0, w: image(name).naturalWidth, h: image(name).naturalHeight };
}

function measureContent(img: HTMLImageElement): ContentBox {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let minX = canvas.width;
  let minY = canvas.height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] < 48) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX) return { x: 0, y: 0, w: canvas.width, h: canvas.height };
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

export function drawCover(
  ctx: CanvasRenderingContext2D,
  name: AssetName,
  x: number,
  y: number,
  w: number,
  h: number,
  parallaxX = 0,
): void {
  const img = image(name);
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const tile = dw;
  let ox = x - ((parallaxX % tile) + tile) % tile;
  const oy = y + (h - dh) * 0.35;
  while (ox < x + w) {
    ctx.drawImage(img, ox, oy, dw, dh);
    ox += tile - 1;
  }
}
