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

export function comicTextFit(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  maxWidth: number,
  fill = PAL.goldLite,
  align: CanvasTextAlign = "center",
): void {
  let fitted = size;
  ctx.font = `900 ${fitted}px "Trebuchet MS", "Arial Black", Impact, sans-serif`;
  while (fitted > 9 && ctx.measureText(text).width > maxWidth) {
    fitted -= 0.5;
    ctx.font = `900 ${fitted}px "Trebuchet MS", "Arial Black", Impact, sans-serif`;
  }
  comicText(ctx, text, x, y, fitted, fill, align);
}

export function drawRampartBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  parallaxX: number,
  vignette = false,
  bg: "bg_castle_ramparts.jpg" | "bg_lava_forge.jpg" | "bg_frozen_crypt.jpg" = "bg_castle_ramparts.jpg",
): void {
  ctx.fillStyle = "#1a120c";
  ctx.fillRect(0, 0, w, h);
  drawCover(ctx, bg, 0, 0, w, h, parallaxX);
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

export function drawProp(
  ctx: CanvasRenderingContext2D,
  kind: "crate" | "barrel" | "chest",
  x: number,
  y: number,
  flash = 0,
): void {
  ctx.save();
  if (flash > 0) ctx.globalAlpha = 0.7 + flash;
  if (kind === "crate") {
    ctx.fillStyle = "#b5793a";
    ctx.fillRect(x - 16, y - 30, 32, 30);
    ink(ctx, 3);
    ctx.strokeRect(x - 16, y - 30, 32, 30);
    ctx.strokeStyle = "#5a3416";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 15);
    ctx.lineTo(x + 16, y - 15);
    ctx.moveTo(x, y - 30);
    ctx.lineTo(x, y);
    ctx.stroke();
  } else if (kind === "barrel") {
    ctx.fillStyle = "#8a5428";
    ctx.beginPath();
    ctx.ellipse(x, y - 16, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ink(ctx, 3);
    ctx.stroke();
    ctx.strokeStyle = "#d5dde8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 22);
    ctx.lineTo(x + 13, y - 22);
    ctx.moveTo(x - 13, y - 10);
    ctx.lineTo(x + 13, y - 10);
    ctx.stroke();
  } else {
    drawChest(ctx, x, y, false);
    ctx.fillStyle = `rgba(255, 226, 122, ${0.28 + Math.sin(performance.now() / 180) * 0.12})`;
    ctx.beginPath();
    ctx.arc(x, y - 18, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawMeat(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  const bob = Math.sin(t * 5 + x * 0.04) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = "#c45a3a";
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 8, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, 2.5);
  ctx.stroke();
  ctx.fillStyle = "#f0d2b0";
  ctx.fillRect(8, -3, 8, 4);
  ink(ctx, 2);
  ctx.strokeRect(8, -3, 8, 4);
  ctx.restore();
}

export function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, filled: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.bezierCurveTo(-10, -4, -8, -12, 0, -6);
  ctx.bezierCurveTo(8, -12, 10, -4, 0, 4);
  ctx.closePath();
  ctx.fillStyle = filled ? PAL.crimsonLite : "rgba(26,18,12,0.55)";
  ctx.fill();
  ink(ctx, 2);
  ctx.stroke();
  ctx.restore();
}

export function drawSecretHint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  world: 1 | 2 | 3,
  t: number,
): void {
  ctx.save();
  if (world === 1) {
    ctx.strokeStyle = "rgba(90, 61, 36, 0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 18);
    ctx.lineTo(x - 2, y - 8);
    ctx.lineTo(x - 8, y + 4);
    ctx.moveTo(x + 4, y - 16);
    ctx.lineTo(x + 10, y - 4);
    ctx.stroke();
  } else {
    const glow = 0.35 + Math.sin(t * 4) * 0.2;
    ctx.fillStyle = world === 2 ? `rgba(255, 138, 42, ${glow})` : `rgba(122, 215, 255, ${glow})`;
    ctx.beginPath();
    ctx.arc(x, y - 10, 8, 0, Math.PI * 2);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();
  }
  ctx.restore();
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

export interface SlashPose {
  progress: number;
  combo: number;
  air: boolean;
}

export function slashPhase(progress: number): "windup" | "strike" | "follow" {
  if (progress < 0.22) return "windup";
  if (progress < 0.58) return "strike";
  return "follow";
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
    slashPose?: SlashPose | null;
    runFrame?: number;
  },
): void {
  ctx.save();
  if (opts.hurt && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.45;

  if (opts.ball) {
    const spin = opts.spin ?? t * 8;
    drawSprite(ctx, "knight_ball.png", x, y - h * 0.5, h, {
      anchor: "center",
      rotation: spin,
      fitContentHeight: true,
    });
    ctx.restore();
    return;
  }

  const pose = opts.slashPose ?? (opts.slash > 0 ? { progress: 1 - opts.slash, combo: 2, air: false } : null);
  const moving = Math.abs(opts.vx ?? 0) > 20;
  let lean = opts.air
    ? Math.max(-0.18, Math.min(0.18, (opts.vx ?? 0) * 0.00055))
    : moving
      ? facing * 0.05
      : 0;
  let lunge = 0;

  if (pose) {
    const phase = slashPhase(pose.progress);
    if (phase === "windup") {
      lunge = -h * 0.04 * (pose.progress / 0.22);
    } else if (phase === "strike") {
      const u = (pose.progress - 0.22) / 0.36;
      lunge = -h * 0.04 + h * 0.12 * u;
    } else {
      const u = (pose.progress - 0.58) / 0.42;
      lunge = h * 0.08 * (1 - u);
    }
    lean = 0;
  }

  ctx.translate(x + facing * lunge, y);
  ctx.rotate(lean * facing);
  const sprite = knightSprite(pose, opts.runFrame ?? 0, moving, opts.air);
  drawSprite(ctx, sprite, 0, 0, h, {
    flip: knightFlip(facing),
    anchor: "feet",
    lockKnightBody: true,
  });

  if (pose && pose.progress >= 0.18) drawSwordCrescent(ctx, h, facing, pose);
  if (opts.bash > 0) {
    ctx.strokeStyle = "rgba(255, 229, 138, 0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(facing * h * 0.28, -h * 0.42, h * 0.22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

const RUN_FRAMES = ["knight_run_1.png", "knight_run_2.png", "knight_run_3.png", "knight_run_4.png"] as const;
const SWING_FRAMES = ["knight_swing_1.png", "knight_swing_2.png", "knight_swing_3.png"] as const;

function knightSprite(
  pose: SlashPose | null,
  runFrame: number,
  moving: boolean,
  air: boolean,
): (typeof RUN_FRAMES)[number] | (typeof SWING_FRAMES)[number] | "knight_run.png" {
  if (pose) {
    if (pose.progress < 0.22) return SWING_FRAMES[0];
    if (pose.progress < 0.58) return SWING_FRAMES[1];
    return SWING_FRAMES[2];
  }
  if (moving && !air) return RUN_FRAMES[Math.abs(Math.floor(runFrame)) % RUN_FRAMES.length];
  return "knight_run.png";
}

function knightFlip(facing: number): boolean {
  // Idle, run, and swing frames are all drawn facing right.
  return facing < 0;
}

function drawSwordCrescent(
  ctx: CanvasRenderingContext2D,
  h: number,
  facing: number,
  pose: SlashPose,
): void {
  const phase = slashPhase(pose.progress);
  const sweep = phase === "strike" ? (pose.progress - 0.22) / 0.36 : phase === "follow" ? 1 : 0;
  if (sweep <= 0) return;
  const fade = phase === "follow" ? Math.max(0, 1 - (pose.progress - 0.58) / 0.42) : 1;
  const arc = crescentArc(pose);
  const end = arc.start + (arc.end - arc.start) * Math.min(1, sweep);
  ctx.save();
  ctx.scale(facing, 1);
  ctx.lineCap = "round";
  ctx.strokeStyle = `rgba(62,240,255,${0.35 + 0.6 * fade})`;
  ctx.lineWidth = Math.max(7, h * 0.16);
  ctx.beginPath();
  ctx.arc(h * 0.08, -h * 0.46, h * 0.62, arc.start, end, arc.end < arc.start);
  ctx.stroke();
  ctx.strokeStyle = `rgba(232,252,255,${0.85 * fade})`;
  ctx.lineWidth = Math.max(2.5, h * 0.045);
  ctx.stroke();
  ctx.restore();
}

function crescentArc(pose: SlashPose): { start: number; end: number } {
  if (pose.air) return { start: -1.35, end: 1.15 };
  if (pose.combo === 1) return { start: -2.35, end: -0.15 };
  if (pose.combo === 3) return { start: 1.15, end: -1.55 };
  return { start: -0.85, end: 0.95 };
}

function enemyWalkPose(anim: number, facing: number, moving: boolean, lunging: boolean): { bob: number; lean: number } {
  const stepping = moving && !lunging;
  return {
    bob: stepping ? Math.abs(Math.sin(anim * 7)) * 3 : 0,
    lean: stepping ? facing * 0.05 : 0,
  };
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
  flash = 0,
  attackAnim = 0,
  moving = false,
): void {
  const lunging = telegraph > 0 || attackAnim > 0;
  const pose = enemyWalkPose(t, facing, moving, lunging);
  ctx.save();
  ctx.translate(x, y - pose.bob);
  ctx.rotate(pose.lean);
  drawSprite(ctx, lunging ? "enemy_skeleton_2.png" : "enemy_skeleton_1.png", 0, 0, h, {
    flip: facing > 0,
    anchor: "feet",
    lockEnemyBody: true,
    flash,
  });
  if (shielded) {
    ctx.save();
    ctx.translate(facing * h * 0.28, -h * 0.42);
    roundRect(ctx, -h * 0.08, -h * 0.16, h * 0.16, h * 0.32, 4);
    fillStroke(ctx, PAL.silver, 2.5);
    ctx.restore();
  }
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
  flash = 0,
  attackAnim = 0,
  moving = false,
): void {
  const lunging = telegraph > 0 || attackAnim > 0;
  const pose = enemyWalkPose(t, facing, moving, lunging);
  ctx.save();
  ctx.translate(x, y - pose.bob);
  ctx.rotate(pose.lean);
  drawSprite(ctx, lunging ? "enemy_goblin_2.png" : "enemy_goblin_1.png", 0, 0, h, {
    flip: facing > 0,
    anchor: "feet",
    lockEnemyBody: true,
    flash,
  });
  if (telegraph > 0) {
    ctx.strokeStyle = `rgba(255,80,40,${0.45 + telegraph * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(facing * h * 0.1, -h * 0.4);
    ctx.lineTo(facing * h * 0.48, -h * 0.18);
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
  if (cracked) ctx.globalAlpha = 0.92;
  drawSprite(ctx, "boss_skeleton_king.png", x, y, h, {
    flip: facing > 0,
    anchor: "feet",
    lockEnemyBody: true,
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

export function drawWorldBoss(
  ctx: CanvasRenderingContext2D,
  sprite: "boss_goblin_king.png" | "boss_magma_golem.png" | "boss_skeleton_king.png",
  x: number,
  y: number,
  h: number,
  facing: number,
  flash = 0,
): void {
  drawSprite(ctx, sprite, x, y, h, {
    // Boss art faces left, toward a knight approaching from the left.
    flip: facing > 0,
    anchor: "feet",
    lockEnemyBody: true,
    flash,
  });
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
