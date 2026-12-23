import {
  drawCover,
  drawSprite,
  image,
  stoneFill,
  woodFill,
} from "./assets";

export { drawSprite };

export const PAL = {
  ink: "#1a120c",
  skyTop: "#2f8fff",
  skyBot: "#9ad4ff",
  sun: "#ffe27a",
  stone: "#c9a36a",
  stoneMid: "#a67c4a",
  stoneDark: "#6d4e2e",
  stoneLite: "#e2c48a",
  mortar: "#5a3d24",
  banner: "#5b2a8c",
  bannerLite: "#7a3cb0",
  gold: "#f0c040",
  goldLite: "#ffe58a",
  goldDark: "#b8860b",
  crimson: "#b4233a",
  crimsonLite: "#e24a5c",
  crimsonDark: "#7a1426",
  silver: "#d5dde8",
  silverDark: "#8b97a8",
  cyan: "#3ef0ff",
  cyanLite: "#c8fbff",
  purple: "#6a2d9b",
  purpleLite: "#9a55d0",
  ivy: "#2f8a38",
  ivyLite: "#57b24a",
  goblin: "#5aaa3a",
  goblinDark: "#2f6e22",
  bone: "#efe6c9",
  boneDark: "#c8b88a",
  wood: "#8a5428",
  woodDark: "#5a3416",
  mushroom: "#ff7a18",
  mushroomLite: "#ffd24a",
  rail: "#2a4d9b",
  white: "#fff8e8",
};

export function ink(ctx: CanvasRenderingContext2D, w = 3): void {
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = w;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

export function fillStroke(
  ctx: CanvasRenderingContext2D,
  fill: string,
  w = 3,
): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ink(ctx, w);
  ctx.stroke();
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function comicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fill = PAL.goldLite,
  align: CanvasTextAlign = "left",
): void {
  ctx.font = `900 ${size}px "Trebuchet MS", "Arial Black", Impact, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, size * 0.18);
  ctx.strokeStyle = PAL.ink;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function drawRampartBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  parallaxX: number,
  vignette = false,
): void {
  ctx.fillStyle = "#1a120c";
  ctx.fillRect(0, 0, w, h);
  drawCover(ctx, "bg_castle_ramparts.jpg", 0, 0, w, h, parallaxX);
  if (vignette) {
    ctx.fillStyle = "rgba(8, 6, 12, 0.62)";
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.15, w / 2, h * 0.5, h * 0.78);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.72)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

function fillPatternRect(
  ctx: CanvasRenderingContext2D,
  pattern: CanvasPattern,
  x: number,
  y: number,
  w: number,
  h: number,
  outline: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = pattern;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.fillStyle = "rgba(255, 232, 170, 0.38)";
  ctx.fillRect(x, y, w, Math.min(8, Math.max(4, h * 0.16)));
  ctx.fillStyle = "rgba(40, 22, 10, 0.22)";
  ctx.fillRect(x, y + h - Math.min(7, h * 0.18), w, Math.min(7, h * 0.18));
  ink(ctx, outline);
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawStoneBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  fillPatternRect(ctx, stoneFill(), x, y, w, h, 3.5);
}

export function drawWoodBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  fillPatternRect(ctx, woodFill(), x, y, w, h, 3.5);
}

export function drawTunnelArch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  // Roof slab sits above the crawl opening.
  drawStoneBlock(ctx, x - 6, y - 26, w + 12, 26);
  ctx.fillStyle = "rgba(10, 7, 5, 0.62)";
  ctx.fillRect(x + 16, y, w - 32, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 16, y + h);
  ctx.lineTo(x + 16, y + 8);
  ctx.quadraticCurveTo(x + w / 2, y - 16, x + w - 16, y + 8);
  ctx.lineTo(x + w - 16, y + h);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = "rgba(8, 6, 4, 0.5)";
  ctx.fillRect(x, y - 16, w, h + 16);
  ctx.restore();
  ink(ctx, 4.5);
  ctx.beginPath();
  ctx.moveTo(x + 16, y + h);
  ctx.lineTo(x + 16, y + 8);
  ctx.quadraticCurveTo(x + w / 2, y - 16, x + w - 16, y + 8);
  ctx.lineTo(x + w - 16, y + h);
  ctx.stroke();
  drawStoneBlock(ctx, x, y - 4, 16, h + 4);
  drawStoneBlock(ctx, x + w - 16, y - 4, 16, h + 4);
}

export function drawCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
): void {
  const bob = Math.sin(t * 5 + x * 0.05) * 2.2;
  const spin = Math.abs(Math.cos(t * 6 + x * 0.02));
  const h = r * 2.15;
  drawSprite(ctx, "coin.png", x, y + bob, h, {
    anchor: "center",
    scaleX: 0.28 + spin * 0.72,
  });
  const sparkle = (Math.sin(t * 9 + x) + 1) * 0.5;
  if (sparkle > 0.72) {
    ctx.fillStyle = PAL.goldLite;
    ctx.beginPath();
    ctx.arc(x + r * 0.55, y + bob - r * 0.7, 1.6 + sparkle, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawChest(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  open: boolean,
): void {
  drawSprite(ctx, "chest.png", x, y + 8, open ? 34 : 38, { anchor: "feet" });
  if (open) {
    ctx.fillStyle = "rgba(255, 226, 122, 0.55)";
    ctx.beginPath();
    ctx.arc(x, y - 10, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawKnight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  facing: number,
  t: number,
  opts: {
    ball: boolean;
    walk: number;
    slash: number;
    bash: number;
    hurt: boolean;
    air: boolean;
    spin?: number;
    vx?: number;
  },
): void {
  ctx.save();
  if (opts.hurt && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.45;

  if (opts.ball) {
    const spin = opts.spin ?? t * 8;
    drawSprite(ctx, "knight_ball.png", x, y - h * 0.5, h, {
      anchor: "center",
      rotation: spin,
    });
    ctx.restore();
    return;
  }

  const moving = Math.abs(opts.vx ?? 0) > 20 || opts.walk > 0;
  const bob = opts.air ? 0 : Math.sin(opts.walk * 12) * h * 0.035;
  const lean = opts.air
    ? Math.max(-0.28, Math.min(0.28, (opts.vx ?? 0) * 0.0007))
    : moving
      ? facing * 0.08
      : 0;
  const slash = opts.slash > 0;
  ctx.translate(x, y + bob);
  ctx.rotate(lean * facing);
  const sprite = slash ? "knight_slash.png" : "knight_run.png";
  drawSprite(ctx, sprite, 0, 0, h * 1.02, { flip: facing < 0, anchor: "feet" });

  if (slash) {
    ctx.save();
    ctx.scale(facing, 1);
    ctx.strokeStyle = "rgba(62,240,255,0.95)";
    ctx.lineWidth = Math.max(4, h * 0.08);
    ctx.beginPath();
    ctx.arc(h * 0.12, -h * 0.48, h * 0.52, -1.15, 0.9);
    ctx.stroke();
    ctx.strokeStyle = PAL.cyanLite;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  if (opts.bash > 0) {
    ctx.strokeStyle = "rgba(255, 229, 138, 0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(facing * h * 0.28, -h * 0.42, h * 0.22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  facing: number,
  t: number,
  shielded: boolean,
  telegraph: number,
): void {
  const bob = Math.sin(t * 6 + x) * 1.4;
  drawSprite(ctx, "enemy_skeleton.png", x, y + bob, h, {
    flip: facing > 0,
    anchor: "feet",
  });
  if (shielded) {
    ctx.save();
    ctx.translate(x + facing * h * 0.28, y - h * 0.42);
    roundRect(ctx, -h * 0.08, -h * 0.16, h * 0.16, h * 0.32, 4);
    fillStroke(ctx, PAL.silver, 2.5);
    ctx.restore();
  }
  if (telegraph > 0) {
    ctx.strokeStyle = `rgba(255, 60, 60, ${0.4 + telegraph * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - h * 0.4, h * 0.55, -0.4, 0.8);
    ctx.stroke();
  }
}

export function drawGoblin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  facing: number,
  t: number,
  telegraph: number,
): void {
  const bob = Math.sin(t * 8 + x) * 1.3;
  drawSprite(ctx, "enemy_goblin.png", x, y + bob, h, {
    flip: facing > 0,
    anchor: "feet",
  });
  if (telegraph > 0) {
    ctx.strokeStyle = `rgba(255,80,40,${0.45 + telegraph * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + facing * h * 0.1, y - h * 0.4);
    ctx.lineTo(x + facing * h * 0.48, y - h * 0.18);
    ctx.stroke();
  }
}

export function drawSkeletonKing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  facing: number,
  t: number,
  telegraph: number,
  cracked: boolean,
): void {
  ctx.save();
  if (cracked) ctx.globalAlpha = 0.92;
  drawSprite(ctx, "boss_skeleton_king.png", x, y, h, {
    flip: facing > 0,
    anchor: "feet",
  });
  ctx.restore();
  const pulse = 1 + Math.sin(t * 6) * 0.08;
  const img = image("boss_skeleton_king.png");
  const crystalX = x + (facing > 0 ? -1 : 1) * ((157.8 / img.naturalWidth) - 0.5) * h * (img.naturalWidth / img.naturalHeight);
  const crystalY = y - h + (122.3 / img.naturalHeight) * h;
  ctx.fillStyle = `rgba(62,240,255,${0.18 + Math.sin(t * 6) * 0.08})`;
  ctx.beginPath();
  ctx.arc(crystalX, crystalY, 10 * pulse, 0, Math.PI * 2);
  ctx.fill();
  if (telegraph > 0) {
    ctx.strokeStyle = `rgba(255,50,50,${0.5 + telegraph * 0.4})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y - h * 0.45, h * 0.62, -0.6, 0.9);
    ctx.stroke();
  }
}

export function drawBumperMini(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  flash: number,
): void {
  const scale = 1 + flash * 1.6;
  drawSprite(ctx, "bumper_mushroom.png", x, y + r * 0.85, r * 2.35 * scale, {
    anchor: "feet",
  });
}

export function drawGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  open: boolean,
  t: number,
): void {
  const w = h * 0.7;
  drawStoneBlock(ctx, x - w / 2, y - h, w, h);
  if (!open) {
    drawWoodBlock(ctx, x - w / 2 + 8, y - h + 12, w - 16, h - 12);
  } else {
    ctx.fillStyle = `rgba(62,240,255,${0.22 + Math.sin(t * 4) * 0.1})`;
    ctx.fillRect(x - w / 2 + 8, y - h + 10, w - 16, h - 10);
  }
  comicText(ctx, open ? "LAUNCH" : "GATE", x, y - h - 14, 14, PAL.goldLite, "center");
}

export function drawCyanTrail(
  ctx: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const alpha = i / points.length;
    ctx.strokeStyle = `rgba(62,240,255,${0.15 + alpha * 0.7})`;
    ctx.lineWidth = 2 + alpha * 7;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}
