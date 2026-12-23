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

interface KnightMetric {
  visorToFoot: number;
  footY: number;
  midX: number;
}

interface EnemyMetric {
  footY: number;
  pivotX: number;
  bodyH: number;
}

const images = new Map<AssetName, HTMLImageElement>();
const boxes = new Map<AssetName, ContentBox>();
const knightMetrics = new Map<AssetName, KnightMetric>();
const enemyMetrics = new Map<AssetName, EnemyMetric>();
const flashSprites = new Map<AssetName, HTMLCanvasElement>();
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
      flashSprites.set(name, bakeFlash(img));
      if (name.startsWith("knight_") && name !== "knight_ball.png") {
        knightMetrics.set(name, measureKnight(img));
      }
      if (name.startsWith("enemy_") || name.startsWith("boss_")) {
        enemyMetrics.set(name, measureEnemy(img));
      }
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
    fitContentHeight?: boolean;
    lockKnightBody?: boolean;
    lockEnemyBody?: boolean;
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

  let dx = 0;
  let dy = 0;
  let dw = 0;
  let dh = 0;
  if (opts.lockEnemyBody) {
    const metric = enemyMetric(name);
    const scale = (height / Math.max(1, metric.bodyH)) * (opts.scaleY ?? 1);
    dw = size.w * scale * (opts.scaleX ?? 1);
    dh = size.h * scale;
    dx = -metric.pivotX * scale * (opts.scaleX ?? 1);
    dy = -metric.footY * scale;
  } else if (opts.lockKnightBody) {
    const box = contentBox(name);
    const idle = knightMetric("knight_run.png");
    const metric = knightMetric(name);
    const idleBody = Math.max(1, contentBox("knight_run.png").h);
    const targetVisorToFoot = height * (idle.visorToFoot / idleBody);
    const scale = (targetVisorToFoot / Math.max(1, metric.visorToFoot)) * (opts.scaleY ?? 1);
    dw = size.w * scale * (opts.scaleX ?? 1);
    dh = size.h * scale;
    const contentMidX = (box.x + box.w / 2) * scale * (opts.scaleX ?? 1);
    const contentBottom = metric.footY * scale;
    dx = -contentMidX;
    dy = -contentBottom;
  } else if (opts.fitContentHeight || (opts.scaleRef && opts.anchor !== "center")) {
    const box = contentBox(name);
    const refH = opts.fitContentHeight ? box.h : contentBox(opts.scaleRef!).h;
    const scale = (height / Math.max(1, refH)) * (opts.scaleY ?? 1);
    dw = size.w * scale * (opts.scaleX ?? 1);
    dh = size.h * scale;
    const contentMidX = (box.x + box.w / 2) * scale * (opts.scaleX ?? 1);
    const contentMidY = (box.y + box.h / 2) * scale;
    const contentBottom = (box.y + box.h) * scale;
    dx = -contentMidX;
    dy = opts.anchor === "center" ? -contentMidY : -contentBottom;
  } else {
    const aspect = size.w / size.h;
    const h = height * (opts.scaleY ?? 1);
    dw = h * aspect * (opts.scaleX ?? 1);
    dh = h;
    dx = -dw / 2;
    dy = opts.anchor === "center" ? -dh / 2 : -dh;
  }
  ctx.drawImage(source, dx, dy, dw, dh);
  if (opts.flash && opts.flash > 0) {
    const flash = flashSprites.get(name);
    if (flash) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.9, 0.28 + opts.flash * 3.4);
      ctx.drawImage(flash, dx, dy, dw, dh);
      ctx.restore();
    }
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

function enemyMetric(name: AssetName): EnemyMetric {
  const cached = enemyMetrics.get(name);
  if (cached) return cached;
  const box = contentBox(name);
  return {
    footY: box.y + box.h,
    pivotX: box.x + box.w / 2,
    bodyH: Math.max(1, box.h),
  };
}

function knightMetric(name: AssetName): KnightMetric {
  const cached = knightMetrics.get(name);
  if (cached) return cached;
  const box = contentBox(name);
  return {
    visorToFoot: Math.max(1, box.h * 0.58),
    footY: box.y + box.h,
    midX: box.x + box.w / 2,
  };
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

function bakeFlash(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

function solidPixel(data: Uint8ClampedArray, i: number): boolean {
  if (data[i + 3] < 110) return false;
  return data[i] + data[i + 1] + data[i + 2] >= 96;
}

function measureEnemy(img: HTMLImageElement): EnemyMetric {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { footY: img.naturalHeight, pivotX: img.naturalWidth / 2, bodyH: img.naturalHeight };
  }
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const rowCount = new Array<number>(canvas.height).fill(0);
  for (let y = 0; y < canvas.height; y++) {
    let count = 0;
    for (let x = 0; x < canvas.width; x++) {
      if (solidPixel(data, (y * canvas.width + x) * 4)) count += 1;
    }
    rowCount[y] = count;
  }
  let head = 0;
  while (head < canvas.height && rowCount[head] < 22) head += 1;
  let foot = canvas.height - 1;
  while (foot > head && rowCount[foot] < 8) foot -= 1;
  if (head >= foot) {
    head = 0;
    foot = canvas.height - 1;
  }
  const bodyH = Math.max(1, foot - head + 1);
  const y0 = head + Math.floor(bodyH * 0.34);
  const y1 = head + Math.floor(bodyH * 0.68);
  let sumX = 0;
  let samples = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (!solidPixel(data, (y * canvas.width + x) * 4)) continue;
      sumX += x;
      samples += 1;
    }
  }
  return {
    footY: foot + 1,
    pivotX: samples > 0 ? sumX / samples : canvas.width / 2,
    bodyH,
  };
}

function measureKnight(img: HTMLImageElement): KnightMetric {
  const box = measureContent(img);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { visorToFoot: Math.max(1, box.h * 0.58), footY: box.y + box.h, midX: box.x + box.w / 2 };
  }
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let visorSum = 0;
  let visorCount = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const a = data[i + 3];
      if (a < 48) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (b > 140 && g > 140 && r < 120 && b > r + 40) {
        visorSum += y;
        visorCount += 1;
      }
    }
  }
  const footY = box.y + box.h;
  const visorY = visorCount > 0 ? visorSum / visorCount : box.y + box.h * 0.42;
  return {
    visorToFoot: Math.max(1, footY - visorY),
    footY,
    midX: box.x + box.w / 2,
  };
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
