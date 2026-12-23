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

export function drawSky(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, PAL.skyTop);
  g.addColorStop(1, PAL.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(255, 226, 122, 0.95)";
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.14, Math.min(w, h) * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, 3);
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 220 + t * 12) % (w + 180)) - 80;
    const cy = 40 + (i % 3) * 28;
    cloud(ctx, cx, cy, 34 + (i % 2) * 10);
  }
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.beginPath();
  ctx.arc(x, y, s * 0.55, 0, Math.PI * 2);
  ctx.arc(x + s * 0.5, y + 4, s * 0.42, 0, Math.PI * 2);
  ctx.arc(x - s * 0.45, y + 6, s * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, 2.5);
  ctx.stroke();
}

export function drawCastleSilhouette(
  ctx: CanvasRenderingContext2D,
  w: number,
  ground: number,
  parallax: number,
  far: boolean,
): void {
  ctx.save();
  ctx.translate(-parallax, 0);
  const base = far ? "#6d87b0" : "#8a6a48";
  const dark = far ? "#4d678c" : "#5c4630";
  ctx.fillStyle = base;
  const span = w + 800;
  for (let x = -200; x < span; x += far ? 180 : 240) {
    const tw = far ? 70 : 96;
    const th = far ? 150 : 210;
    ctx.fillRect(x, ground - th, tw, th);
    ctx.beginPath();
    ctx.moveTo(x - 8, ground - th);
    ctx.lineTo(x + tw / 2, ground - th - (far ? 36 : 52));
    ctx.lineTo(x + tw + 8, ground - th);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(x + tw * 0.35, ground - th + 28, tw * 0.3, far ? 28 : 40);
    ctx.fillStyle = base;
  }
  ctx.fillStyle = far ? "#7d97be" : PAL.stoneMid;
  ctx.fillRect(-200, ground - (far ? 70 : 90), span, far ? 70 : 90);
  ctx.restore();
}

export function drawStoneBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.fillStyle = PAL.stone;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PAL.stoneLite;
  ctx.fillRect(x, y, w, Math.min(8, h * 0.18));
  ctx.strokeStyle = PAL.mortar;
  ctx.lineWidth = 2;
  const bh = 18;
  const bw = 28;
  for (let yy = y; yy < y + h; yy += bh) {
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x + w, yy);
    ctx.stroke();
    const off = Math.floor((yy - y) / bh) % 2 === 0 ? 0 : bw / 2;
    for (let xx = x + off; xx < x + w; xx += bw) {
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      ctx.lineTo(xx, Math.min(y + h, yy + bh));
      ctx.stroke();
    }
  }
  ink(ctx, 3);
  ctx.strokeRect(x, y, w, h);
}

export function drawBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  t: number,
): void {
  const wave = Math.sin(t * 3 + x) * 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 22, y);
  ctx.lineTo(x + 22 + wave, y + h);
  ctx.lineTo(x + 11, y + h - 10);
  ctx.lineTo(x + wave, y + h);
  ctx.closePath();
  fillStroke(ctx, PAL.banner, 3);
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(x + 11, y + 16);
  ctx.lineTo(x + 16, y + 26);
  ctx.lineTo(x + 6, y + 26);
  ctx.closePath();
  ctx.fill();
}

export function drawIvy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
): void {
  ctx.strokeStyle = PAL.ivy;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 10, y + h * 0.4, x - 4, y + h);
  ctx.stroke();
  ctx.fillStyle = PAL.ivyLite;
  for (let i = 0; i < 5; i++) {
    const yy = y + (h * i) / 5;
    ctx.beginPath();
    ctx.ellipse(x + (i % 2 === 0 ? 8 : -8), yy, 7, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();
  }
}

export function drawTorch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
): void {
  ctx.fillStyle = PAL.woodDark;
  ctx.fillRect(x - 3, y, 6, 18);
  ink(ctx, 2);
  ctx.strokeRect(x - 3, y, 6, 18);
  const flicker = 8 + Math.sin(t * 14 + x) * 2;
  ctx.beginPath();
  ctx.moveTo(x, y - flicker - 8);
  ctx.quadraticCurveTo(x + 8, y - 4, x, y + 2);
  ctx.quadraticCurveTo(x - 8, y - 4, x, y - flicker - 8);
  fillStroke(ctx, "#ff9a1a", 2);
  ctx.fillStyle = "#ffe58a";
  ctx.beginPath();
  ctx.arc(x, y - 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
): void {
  const sx = Math.abs(Math.cos(t * 6 + x)) * 0.7 + 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, 1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  fillStroke(ctx, PAL.gold, 2.5);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.strokeStyle = PAL.goldDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PAL.goldLite;
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.25, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawChest(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  open: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  roundRect(ctx, -18, -16, 36, 22, 3);
  fillStroke(ctx, PAL.wood, 3);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-18, -8, 36, 5);
  ink(ctx, 2);
  ctx.strokeRect(-18, -8, 36, 5);
  if (open) {
    ctx.beginPath();
    ctx.moveTo(-18, -16);
    ctx.lineTo(-14, -30);
    ctx.lineTo(20, -28);
    ctx.lineTo(18, -16);
    ctx.closePath();
    fillStroke(ctx, PAL.woodDark, 3);
  } else {
    roundRect(ctx, -18, -26, 36, 12, 3);
    fillStroke(ctx, PAL.woodDark, 3);
  }
  ctx.restore();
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
  },
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (opts.hurt && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.45;

  if (opts.ball) {
    const r = h * 0.25;
    ctx.translate(0, -r);
    ctx.rotate((t * 12) % (Math.PI * 2));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    fillStroke(ctx, PAL.crimson, Math.max(2.5, h * 0.045));
    ctx.fillStyle = PAL.crimsonDark;
    ctx.beginPath();
    ctx.arc(0, r * 0.15, r * 0.92, 0.15, Math.PI - 0.15);
    ctx.fill();
    ctx.strokeStyle = PAL.silver;
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ink(ctx, 2);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAL.cyan;
    roundRect(ctx, -r * 0.48, -r * 0.2, r * 0.96, r * 0.3, 3);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();
    ctx.fillStyle = PAL.cyanLite;
    ctx.fillRect(-r * 0.28, -r * 0.12, r * 0.28, r * 0.08);
    ctx.fillStyle = PAL.purple;
    ctx.beginPath();
    ctx.moveTo(-r * 0.15, r * 0.62);
    ctx.quadraticCurveTo(-r * 0.05, r * 1.15, r * 0.28, r * 0.7);
    ctx.closePath();
    fillStroke(ctx, PAL.purple, 2);
    ctx.restore();
    return;
  }

  const bob = opts.air ? 0 : Math.sin(opts.walk * 10) * h * 0.018;
  const stride = Math.sin(opts.walk * 10) * h * 0.07;
  ctx.translate(0, bob);

  // cape
  ctx.beginPath();
  ctx.moveTo(-h * 0.06, -h * 0.64);
  ctx.quadraticCurveTo(-h * 0.5, -h * 0.42, -h * 0.34, -h * 0.02);
  ctx.quadraticCurveTo(-h * 0.18, -h * 0.12, -h * 0.04, -h * 0.22);
  ctx.closePath();
  fillStroke(ctx, PAL.purple, 2.5);
  ctx.fillStyle = PAL.purpleLite;
  ctx.beginPath();
  ctx.moveTo(-h * 0.1, -h * 0.58);
  ctx.quadraticCurveTo(-h * 0.34, -h * 0.36, -h * 0.26, -h * 0.12);
  ctx.lineTo(-h * 0.12, -h * 0.24);
  ctx.closePath();
  ctx.fill();

  // boots and greaves
  roundRect(ctx, -h * 0.17, -h * 0.3, h * 0.13, h * 0.22, 3);
  fillStroke(ctx, PAL.silverDark, 2.2);
  roundRect(ctx, h * 0.03 + stride * 0.15, -h * 0.3, h * 0.13, h * 0.22, 3);
  fillStroke(ctx, PAL.silver, 2.2);
  roundRect(ctx, -h * 0.19, -h * 0.1, h * 0.16, h * 0.1, 3);
  fillStroke(ctx, PAL.ink, 2);
  roundRect(ctx, h * 0.02 + stride * 0.15, -h * 0.1, h * 0.16, h * 0.1, 3);
  fillStroke(ctx, "#2a2118", 2);

  // torso
  roundRect(ctx, -h * 0.2, -h * 0.64, h * 0.4, h * 0.38, 7);
  fillStroke(ctx, PAL.crimson, 3);
  ctx.fillStyle = PAL.crimsonLite;
  ctx.fillRect(-h * 0.16, -h * 0.6, h * 0.12, h * 0.28);
  ctx.fillStyle = PAL.silver;
  roundRect(ctx, -h * 0.22, -h * 0.66, h * 0.16, h * 0.12, 4);
  fillStroke(ctx, PAL.silver, 2);
  roundRect(ctx, h * 0.06, -h * 0.66, h * 0.16, h * 0.12, 4);
  fillStroke(ctx, PAL.silver, 2);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-h * 0.2, -h * 0.4, h * 0.4, h * 0.045);
  ctx.beginPath();
  ctx.arc(0, -h * 0.48, h * 0.045, 0, Math.PI * 2);
  fillStroke(ctx, PAL.gold, 1.5);

  // shield
  ctx.save();
  ctx.translate(-h * 0.28, -h * 0.44);
  if (opts.bash > 0) ctx.translate(-h * 0.14, -h * 0.02);
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.16);
  ctx.lineTo(h * 0.13, -h * 0.09);
  ctx.lineTo(h * 0.11, h * 0.12);
  ctx.lineTo(0, h * 0.2);
  ctx.lineTo(-h * 0.11, h * 0.12);
  ctx.lineTo(-h * 0.13, -h * 0.09);
  ctx.closePath();
  fillStroke(ctx, PAL.purple, 2.5);
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.07);
  ctx.lineTo(h * 0.035, -h * 0.02);
  ctx.lineTo(h * 0.05, -h * 0.05);
  ctx.lineTo(0, h * 0.05);
  ctx.lineTo(-h * 0.05, -h * 0.05);
  ctx.lineTo(-h * 0.035, -h * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // helmet
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.76, h * 0.17, h * 0.16, 0, 0, Math.PI * 2);
  fillStroke(ctx, PAL.silver, 3);
  ctx.fillStyle = PAL.silverDark;
  ctx.beginPath();
  ctx.ellipse(-h * 0.04, -h * 0.74, h * 0.1, h * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.cyan;
  roundRect(ctx, -h * 0.13, -h * 0.8, h * 0.26, h * 0.075, 3);
  ctx.fill();
  ink(ctx, 2);
  ctx.stroke();
  ctx.fillStyle = PAL.cyanLite;
  ctx.fillRect(-h * 0.09, -h * 0.785, h * 0.1, h * 0.025);
  ctx.fillStyle = PAL.crimson;
  ctx.beginPath();
  ctx.moveTo(-h * 0.04, -h * 0.9);
  ctx.lineTo(0, -h * 1.02);
  ctx.lineTo(h * 0.05, -h * 0.9);
  ctx.closePath();
  fillStroke(ctx, PAL.crimson, 2);

  // sword
  ctx.save();
  ctx.translate(h * 0.18, -h * 0.5);
  const swing = opts.slash > 0 ? -1.35 + (1 - opts.slash) * 2.4 : 0.42;
  ctx.rotate(swing);
  roundRect(ctx, -h * 0.035, 0, h * 0.07, h * 0.14, 2);
  fillStroke(ctx, PAL.silverDark, 2);
  ctx.beginPath();
  ctx.moveTo(-h * 0.025, 0);
  ctx.lineTo(h * 0.03, 0);
  ctx.lineTo(h * 0.02, -h * 0.46);
  ctx.lineTo(-h * 0.01, -h * 0.5);
  ctx.closePath();
  fillStroke(ctx, PAL.silver, 2);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-h * 0.07, -h * 0.02, h * 0.15, h * 0.04);
  ink(ctx, 1.5);
  ctx.strokeRect(-h * 0.07, -h * 0.02, h * 0.15, h * 0.04);
  ctx.restore();

  if (opts.slash > 0) {
    ctx.strokeStyle = "rgba(62,240,255,0.95)";
    ctx.lineWidth = Math.max(4, h * 0.07);
    ctx.beginPath();
    ctx.arc(h * 0.08, -h * 0.46, h * 0.46, -1.2, 0.85);
    ctx.stroke();
    ctx.strokeStyle = PAL.cyanLite;
    ctx.lineWidth = 2;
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
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  const bob = Math.sin(t * 6) * 1.5;
  ctx.translate(0, bob);
  ctx.beginPath();
  ctx.moveTo(-h * 0.06, -h * 0.58);
  ctx.quadraticCurveTo(-h * 0.34, -h * 0.3, -h * 0.22, -h * 0.02);
  ctx.lineTo(-h * 0.04, -h * 0.2);
  ctx.closePath();
  fillStroke(ctx, PAL.purple, 2);

  roundRect(ctx, -h * 0.15, -h * 0.28, h * 0.11, h * 0.2, 2);
  fillStroke(ctx, PAL.boneDark, 2);
  roundRect(ctx, h * 0.04, -h * 0.28, h * 0.11, h * 0.2, 2);
  fillStroke(ctx, PAL.bone, 2);
  roundRect(ctx, -h * 0.17, -h * 0.1, h * 0.14, h * 0.1, 2);
  fillStroke(ctx, PAL.silverDark, 2);
  roundRect(ctx, h * 0.03, -h * 0.1, h * 0.14, h * 0.1, 2);
  fillStroke(ctx, PAL.silver, 2);

  roundRect(ctx, -h * 0.18, -h * 0.58, h * 0.36, h * 0.32, 4);
  fillStroke(ctx, PAL.silverDark, 2.5);
  ctx.strokeStyle = PAL.bone;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-h * 0.1, -h * 0.52 + i * h * 0.07);
    ctx.lineTo(h * 0.1, -h * 0.52 + i * h * 0.07);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-h * 0.18, -h * 0.4, h * 0.36, h * 0.035);

  ctx.beginPath();
  ctx.arc(0, -h * 0.72, h * 0.15, 0, Math.PI * 2);
  fillStroke(ctx, PAL.bone, 2.5);
  ctx.fillStyle = PAL.silver;
  ctx.beginPath();
  ctx.arc(0, -h * 0.8, h * 0.14, Math.PI, 0);
  ctx.fill();
  ink(ctx, 2);
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(-h * 0.05, -h * 0.73, h * 0.035, 0, Math.PI * 2);
  ctx.arc(h * 0.05, -h * 0.73, h * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-h * 0.06, -h * 0.66, h * 0.12, h * 0.03);

  if (shielded) {
    roundRect(ctx, h * 0.12, -h * 0.58, h * 0.16, h * 0.32, 3);
    fillStroke(ctx, PAL.silver, 2.5);
  }

  ctx.save();
  ctx.translate(h * 0.16, -h * 0.46);
  ctx.rotate(telegraph > 0 ? -1.4 : 0.4);
  ctx.fillStyle = PAL.silver;
  ctx.fillRect(0, -h * 0.4, h * 0.05, h * 0.42);
  ink(ctx, 2);
  ctx.strokeRect(0, -h * 0.4, h * 0.05, h * 0.42);
  ctx.restore();

  if (telegraph > 0) {
    ctx.strokeStyle = `rgba(255, 60, 60, ${0.4 + telegraph * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -h * 0.4, h * 0.55, -0.4, 0.8);
    ctx.stroke();
  }
  ctx.restore();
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
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.translate(0, Math.sin(t * 8) * 1.2);
  ctx.fillStyle = PAL.purple;
  ctx.beginPath();
  ctx.moveTo(-h * 0.04, -h * 0.55);
  ctx.lineTo(-h * 0.26, -h * 0.1);
  ctx.lineTo(-h * 0.02, -h * 0.22);
  ctx.closePath();
  fillStroke(ctx, PAL.purple, 2);

  roundRect(ctx, -h * 0.16, -h * 0.5, h * 0.32, h * 0.28, 5);
  fillStroke(ctx, PAL.silverDark, 2.5);
  ctx.fillStyle = PAL.crimson;
  ctx.fillRect(-h * 0.16, -h * 0.38, h * 0.32, h * 0.05);

  ctx.beginPath();
  ctx.ellipse(0, -h * 0.64, h * 0.16, h * 0.14, 0, 0, Math.PI * 2);
  fillStroke(ctx, PAL.goblin, 2.5);
  ctx.fillStyle = PAL.silver;
  ctx.beginPath();
  ctx.arc(0, -h * 0.72, h * 0.15, Math.PI, 0);
  ctx.fill();
  ink(ctx, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-h * 0.16, -h * 0.66);
  ctx.lineTo(-h * 0.3, -h * 0.78);
  ctx.lineTo(-h * 0.1, -h * 0.7);
  ctx.closePath();
  fillStroke(ctx, PAL.goblin, 2);
  ctx.beginPath();
  ctx.moveTo(h * 0.16, -h * 0.66);
  ctx.lineTo(h * 0.3, -h * 0.78);
  ctx.lineTo(h * 0.1, -h * 0.7);
  ctx.closePath();
  fillStroke(ctx, PAL.goblin, 2);

  ctx.fillStyle = PAL.goldLite;
  ctx.beginPath();
  ctx.arc(-h * 0.05, -h * 0.66, h * 0.035, 0, Math.PI * 2);
  ctx.arc(h * 0.06, -h * 0.66, h * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(-h * 0.05, -h * 0.66, h * 0.016, 0, Math.PI * 2);
  ctx.arc(h * 0.06, -h * 0.66, h * 0.016, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PAL.purple;
  ctx.beginPath();
  ctx.moveTo(-h * 0.04, -h * 0.78);
  ctx.quadraticCurveTo(0, -h * 0.98, h * 0.08, -h * 0.78);
  ctx.fill();

  ctx.fillStyle = PAL.silverDark;
  roundRect(ctx, -h * 0.14, -h * 0.24, h * 0.1, h * 0.24, 2);
  fillStroke(ctx, PAL.silverDark, 2);
  roundRect(ctx, h * 0.04, -h * 0.24, h * 0.1, h * 0.24, 2);
  fillStroke(ctx, PAL.silver, 2);

  if (telegraph > 0) {
    ctx.strokeStyle = `rgba(255,80,40,${0.45 + telegraph * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(h * 0.1, -h * 0.4);
    ctx.lineTo(h * 0.45, -h * 0.2);
    ctx.stroke();
  }
  ctx.restore();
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
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = PAL.purple;
  ctx.beginPath();
  ctx.moveTo(-h * 0.1, -h * 0.7);
  ctx.quadraticCurveTo(-h * 0.55, -h * 0.3, -h * 0.35, 0);
  ctx.lineTo(-h * 0.05, -h * 0.2);
  ctx.closePath();
  fillStroke(ctx, PAL.purple, 3);

  roundRect(ctx, -h * 0.24, -h * 0.68, h * 0.48, h * 0.42, 6);
  fillStroke(ctx, cracked ? PAL.silverDark : PAL.silver, 3);
  if (cracked) {
    ctx.strokeStyle = PAL.cyan;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-h * 0.1, -h * 0.6);
    ctx.lineTo(0, -h * 0.45);
    ctx.lineTo(-h * 0.06, -h * 0.32);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, -h * 0.82, h * 0.16, 0, Math.PI * 2);
  fillStroke(ctx, PAL.bone, 3);
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(-h * 0.05, -h * 0.84, h * 0.035, 0, Math.PI * 2);
  ctx.arc(h * 0.06, -h * 0.84, h * 0.035, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(-h * 0.16, -h * 0.94);
  ctx.lineTo(-h * 0.1, -h * 1.08);
  ctx.lineTo(0, -h * 0.96);
  ctx.lineTo(h * 0.1, -h * 1.1);
  ctx.lineTo(h * 0.16, -h * 0.94);
  ctx.closePath();
  fillStroke(ctx, PAL.gold, 2.5);

  ctx.fillStyle = PAL.cyan;
  ctx.beginPath();
  ctx.arc(0, -h * 0.5, h * 0.07 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(h * 0.22, -h * 0.55);
  ctx.rotate(telegraph > 0 ? -1.6 : 0.5);
  ctx.fillStyle = PAL.silver;
  ctx.fillRect(0, -h * 0.55, h * 0.07, h * 0.58);
  ink(ctx, 2.5);
  ctx.strokeRect(0, -h * 0.55, h * 0.07, h * 0.58);
  ctx.restore();

  if (telegraph > 0) {
    ctx.strokeStyle = `rgba(255,50,50,${0.5 + telegraph * 0.4})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -h * 0.45, h * 0.7, -0.6, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBumperMini(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  flash: number,
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fillStroke(ctx, flash > 0 ? PAL.mushroomLite : PAL.mushroom, 3);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  fillStroke(ctx, PAL.gold, 2);
  ctx.fillStyle = PAL.white;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.28, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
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
  ctx.fillStyle = PAL.stoneDark;
  ctx.fillRect(x - w / 2, y - h, w, h);
  ink(ctx, 3);
  ctx.strokeRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = open ? "#1a3048" : PAL.woodDark;
  ctx.fillRect(x - w / 2 + 8, y - h + 10, w - 16, h - 10);
  if (!open) {
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const yy = y - h + 24 + i * 18;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + 12, yy);
      ctx.lineTo(x + w / 2 - 12, yy);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = `rgba(62,240,255,${0.25 + Math.sin(t * 4) * 0.1})`;
    ctx.fillRect(x - w / 2 + 8, y - h + 10, w - 16, h - 10);
  }
  comicText(ctx, open ? "LAUNCH" : "GATE", x, y - h - 14, 14, PAL.goldLite, "center");
}
