import { AudioBus } from "./audio";
import { image } from "./assets";
import {
  PAL,
  comicText,
  drawCyanTrail,
  drawRampartBackdrop,
  drawSkeletonKing,
  drawSprite,
  ink,
  roundRect,
} from "./draw";
import { Fx } from "./fx";
import { Input } from "./input";

export const TABLE_W = 768;
export const TABLE_H = 1024;
export const BALL_DIAMETER = TABLE_W * 0.045;
export const BALL_R = BALL_DIAMETER / 2;

const LANE_X = 708;
const LANE_SPAWN_Y = 768;
const DRAIN_L = 346;
const DRAIN_R = 418;
const GRAVITY = 1280;
const MAX_SPEED = 2500;

export interface PinballConfig {
  title: string;
  target: number;
  boss: boolean;
  centerPost: boolean;
  startMult: number;
  ballSpeed: number;
}

export interface PinballResult {
  cleared: boolean;
  drained: boolean;
  score: number;
  bossDown: boolean;
}

interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  bounce: number;
  kind?: "wall" | "sling" | "rail";
}

interface Bumper {
  x: number;
  y: number;
  r: number;
  flash: number;
}

interface Drop {
  x: number;
  y: number;
  w: number;
  h: number;
  down: boolean;
}

interface Flipper {
  px: number;
  py: number;
  len: number;
  rest: number;
  active: number;
  angle: number;
  omega: number;
  side: -1 | 1;
}

function poly(points: [number, number][], bounce: number, kind: Seg["kind"]): Seg[] {
  const segs: Seg[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    segs.push({
      x1: points[i][0],
      y1: points[i][1],
      x2: points[i + 1][0],
      y2: points[i + 1][1],
      bounce,
      kind,
    });
  }
  return segs;
}

export class PinballMode {
  bx = LANE_X;
  by = LANE_SPAWN_Y;
  vx = 0;
  vy = 0;
  spin = 0;
  trail: { x: number; y: number }[] = [];
  live = false;
  plunger = 0;
  charging = false;
  score = 0;
  tilt = 0;
  tilted = false;
  drainLock = 0;
  dropsDown = 0;
  rampLit = false;
  skillWindow = 0;
  skillDone = false;
  mult: number;
  centerPostT = 0;
  centerPostUsed = false;
  bossHp = 8;
  bossFlash = 0;
  charge = 0;
  time = 0;
  message = "";
  messageT = 0;
  drained = false;
  cleared = false;
  bossDown = false;
  enteredPlay = false;
  readonly fx = new Fx();

  segs: Seg[] = [];
  bumpers: Bumper[] = [];
  drops: Drop[] = [];
  flipL: Flipper;
  flipR: Flipper;
  slingFlash = 0;
  bossCrystal = { x: 384, y: 168 };

  constructor(
    private audio: AudioBus,
    public cfg: PinballConfig,
  ) {
    this.mult = cfg.startMult;
    this.buildTable();
    this.flipL = {
      px: 246,
      py: 922,
      len: 90,
      rest: 0.42,
      active: -0.48,
      angle: 0.42,
      omega: 0,
      side: -1,
    };
    this.flipR = {
      px: 522,
      py: 922,
      len: 90,
      rest: Math.PI - 0.42,
      active: Math.PI + 0.48,
      angle: Math.PI - 0.42,
      omega: 0,
      side: 1,
    };
    this.bossCrystal = crystalWorld(384, 268, 250, -1);
    this.resetBall();
  }

  private buildTable(): void {
    this.segs = [
      ...poly(
        [
          [54, 268],
          [46, 360],
          [40, 500],
          [42, 640],
          [52, 740],
          [70, 792],
        ],
        0.55,
        "rail",
      ),
      ...poly(
        [
          [54, 268],
          [120, 214],
          [210, 188],
          [300, 176],
          [384, 172],
          [470, 178],
          [550, 198],
          [610, 230],
          [648, 268],
        ],
        0.48,
        "rail",
      ),
      ...poly(
        [
          [648, 268],
          [642, 360],
          [648, 500],
          [646, 640],
          [636, 740],
          [618, 792],
        ],
        0.42,
        "rail",
      ),
      ...poly(
        [
          [70, 792],
          [118, 828],
          [176, 872],
          [220, 910],
          [236, 948],
        ],
        0.38,
        "wall",
      ),
      ...poly(
        [
          [618, 792],
          [590, 828],
          [548, 872],
          [528, 910],
          [532, 948],
        ],
        0.38,
        "wall",
      ),
      ...poly(
        [
          [78, 800],
          [132, 842],
          [188, 886],
          [228, 918],
        ],
        1.2,
        "sling",
      ),
      ...poly(
        [
          [640, 808],
          [590, 848],
          [548, 890],
          [530, 918],
        ],
        1.2,
        "sling",
      ),
      { x1: DRAIN_L, y1: 792, x2: DRAIN_L, y2: 1010, bounce: 0.25, kind: "wall" },
      { x1: DRAIN_R, y1: 792, x2: DRAIN_R, y2: 1010, bounce: 0.25, kind: "wall" },
      { x1: 236, y1: 948, x2: DRAIN_L, y2: 1004, bounce: 0.2, kind: "wall" },
      { x1: 532, y1: 948, x2: DRAIN_R, y2: 1004, bounce: 0.2, kind: "wall" },
      { x1: 28, y1: 800, x2: 36, y2: 1010, bounce: 0.3, kind: "rail" },
      { x1: 36, y1: 1010, x2: 236, y2: 1010, bounce: 0.15, kind: "wall" },
      { x1: 532, y1: 1010, x2: 742, y2: 1010, bounce: 0.15, kind: "wall" },
      ...poly(
        [
          [668, 318],
          [672, 480],
          [676, 700],
          [678, 800],
        ],
        0.28,
        "rail",
      ),
      ...poly(
        [
          [746, 286],
          [750, 480],
          [748, 700],
          [744, 812],
        ],
        0.28,
        "rail",
      ),
      { x1: 678, y1: 812, x2: 744, y2: 812, bounce: 0.2, kind: "wall" },
      ...poly(
        [
          [746, 286],
          [730, 236],
          [690, 214],
          [648, 236],
          [620, 268],
        ],
        0.35,
        "rail",
      ),
    ];
    this.bumpers = [
      { x: 230, y: 300, r: 34, flash: 0 },
      { x: 360, y: 268, r: 34, flash: 0 },
      { x: 500, y: 308, r: 34, flash: 0 },
      { x: 286, y: 400, r: 34, flash: 0 },
      { x: 430, y: 412, r: 34, flash: 0 },
    ];
    this.drops = [
      { x: 118, y: 500, w: 22, h: 54, down: false },
      { x: 152, y: 500, w: 22, h: 54, down: false },
      { x: 186, y: 500, w: 22, h: 54, down: false },
    ];
  }

  resetBall(): void {
    this.bx = LANE_X;
    this.by = LANE_SPAWN_Y;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    this.trail = [];
    this.live = false;
    this.plunger = 0;
    this.charging = false;
    this.tilted = false;
    this.tilt = 0;
    this.centerPostUsed = false;
    this.centerPostT = 0;
    this.skillDone = false;
    this.drained = false;
    this.enteredPlay = false;
  }

  update(dt: number, input: Input): PinballResult {
    this.time += dt;
    this.fx.update(dt);
    this.messageT = Math.max(0, this.messageT - dt);
    this.bossFlash = Math.max(0, this.bossFlash - dt);
    this.slingFlash = Math.max(0, this.slingFlash - dt);
    this.drainLock = Math.max(0, this.drainLock - dt);
    this.skillWindow = Math.max(0, this.skillWindow - dt);
    this.centerPostT = Math.max(0, this.centerPostT - dt);
    for (const b of this.bumpers) b.flash = Math.max(0, b.flash - dt);

    if (this.fx.hitstop > 0) return this.result();

    this.updateFlippers(dt, input);

    if (!this.live) {
      if (input.plunger) {
        this.charging = true;
        this.plunger = Math.min(1, this.plunger + dt * 0.85);
      } else if (this.charging && (input.plungerReleased || !input.plunger)) {
        const power = 1760 + this.plunger * 640;
        this.vy = -power;
        this.vx = -20;
        this.live = true;
        this.charging = false;
        this.audio.plunger();
        this.skillWindow = 1.8;
        if (this.plunger > 0.72 && this.plunger < 0.92) {
          this.score += 1500 * this.mult;
          this.skillDone = true;
          this.audio.skill();
          this.fx.float(384, 460, "SKILL SHOT!", PAL.cyanLite);
          this.message = "SKILL SHOT BONUS";
          this.messageT = 1.4;
        }
        this.plunger = 0;
      }
      return this.checkEnd();
    }

    if (input.nudgePressed && !this.tilted) {
      this.vx += (Math.random() - 0.5) * 110;
      this.vy -= 50;
      this.tilt += 0.22;
      this.fx.shake = 10;
      this.audio.flipper();
      if (this.tilt >= 1) {
        this.tilted = true;
        this.audio.tilt();
        this.message = "TILT";
        this.messageT = 2;
      }
    }
    this.tilt = Math.max(0, this.tilt - dt * 0.08);

    const steps = 10;
    const sdt = dt / steps;
    for (let i = 0; i < steps; i++) this.step(sdt);

    this.spin += (this.vx * dt) / BALL_R;
    this.trail.push({ x: this.bx, y: this.by });
    if (this.trail.length > 12) this.trail.shift();

    if (this.bx < 640) this.enteredPlay = true;

    if (this.by > TABLE_H + 18 && this.drainLock <= 0) {
      if (!this.enteredPlay && this.bx > 650) {
        this.resetBall();
      } else if (this.cfg.centerPost && !this.centerPostUsed && this.bx > DRAIN_L && this.bx < DRAIN_R) {
        this.centerPostUsed = true;
        this.centerPostT = 1.4;
        this.by = 900;
        this.vy = -520;
        this.vx *= 0.4;
        this.audio.bumper();
        this.fx.float(384, 860, "CENTER POST");
      } else {
        this.drained = true;
        this.live = false;
        this.audio.drain();
      }
    }

    if (this.score >= this.cfg.target && !this.cfg.boss) {
      this.cleared = true;
      this.message = "GATE UNLOCKED";
      this.messageT = 2;
    }
    if (this.cfg.boss && this.bossHp <= 0) {
      this.bossDown = true;
      this.cleared = true;
    }
    return this.checkEnd();
  }

  private checkEnd(): PinballResult {
    return this.result();
  }

  private result(): PinballResult {
    return {
      cleared: this.cleared,
      drained: this.drained,
      score: this.score,
      bossDown: this.bossDown,
    };
  }

  private updateFlippers(dt: number, input: Input): void {
    const drive = (f: Flipper, on: boolean) => {
      const target = this.tilted ? f.rest : on ? f.active : f.rest;
      const prev = f.angle;
      const speed = on && !this.tilted ? 18 : 12;
      if (f.angle < target) f.angle = Math.min(target, f.angle + speed * dt);
      else f.angle = Math.max(target, f.angle - speed * dt);
      f.omega = (f.angle - prev) / Math.max(dt, 0.0001);
      if (on && Math.abs(f.angle - prev) > 0.01 && Math.abs(prev - f.rest) < 0.05) this.audio.flipper();
    };
    drive(this.flipL, input.flipL);
    drive(this.flipR, input.flipR);
  }

  private step(dt: number): void {
    this.vy += GRAVITY * dt;
    this.vx *= 0.999;
    this.vy *= 0.999;
    const max = MAX_SPEED * this.cfg.ballSpeed;
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > max) {
      this.vx *= max / sp;
      this.vy *= max / sp;
    }
    this.bx += this.vx * dt;
    this.by += this.vy * dt;

    for (const s of this.segs) this.collideSeg(s);
    for (const b of this.bumpers) this.collideBumper(b);
    for (const d of this.drops) this.collideDrop(d);
    this.collideFlipper(this.flipL);
    this.collideFlipper(this.flipR);
    if (this.centerPostT > 0) {
      this.collideCircle(384, 980, 14, 0.8, false);
    }
    if (this.rampLit) this.tryRamp();
    if (this.cfg.boss) this.collideBoss();

    // Shooter lane opens left under the courtyard arch.
    if (this.live && !this.enteredPlay && this.bx > 650 && this.by < 292) {
      this.bx = 590;
      this.by = Math.min(this.by, 248);
      this.vx = -460;
      this.vy = Math.min(this.vy, 40);
      this.enteredPlay = true;
    }
  }

  private collideSeg(s: Seg): void {
    const hit = closestOnSeg(this.bx, this.by, s.x1, s.y1, s.x2, s.y2);
    const dx = this.bx - hit.x;
    const dy = this.by - hit.y;
    const d = Math.hypot(dx, dy);
    if (d >= BALL_R || d === 0) return;
    const nx = dx / d;
    const ny = dy / d;
    const pen = BALL_R - d;
    this.bx += nx * pen;
    this.by += ny * pen;
    const vn = this.vx * nx + this.vy * ny;
    if (vn < 0) {
      const bounce = s.kind === "sling" ? 1.25 : s.bounce;
      this.vx -= (1 + bounce) * vn * nx;
      this.vy -= (1 + bounce) * vn * ny;
      if (s.kind === "sling") {
        this.score += 50 * this.mult;
        this.slingFlash = 0.12;
        this.audio.bumper();
        this.fx.burst(hit.x, hit.y, PAL.gold, 6, 160);
        this.fx.stars(hit.x, hit.y, 3);
      }
    }
  }

  private collideCircle(x: number, y: number, r: number, bounce: number, bumper: boolean): boolean {
    const dx = this.bx - x;
    const dy = this.by - y;
    const d = Math.hypot(dx, dy);
    const min = r + BALL_R;
    if (d >= min || d === 0) return false;
    const nx = dx / d;
    const ny = dy / d;
    this.bx = x + nx * min;
    this.by = y + ny * min;
    const vn = this.vx * nx + this.vy * ny;
    if (vn < 0) {
      this.vx -= (1 + bounce) * vn * nx;
      this.vy -= (1 + bounce) * vn * ny;
      if (bumper) {
        this.vx += nx * 280;
        this.vy += ny * 280;
      }
    }
    return true;
  }

  private collideBumper(b: Bumper): void {
    if (!this.collideCircle(b.x, b.y, b.r, 0.9, true)) return;
    b.flash = 0.16;
    this.score += 250 * this.mult;
    this.charge = Math.min(1, this.charge + 0.18);
    this.audio.bumper();
    this.fx.burst(b.x, b.y, PAL.mushroomLite, 10, 200);
    this.fx.stars(b.x, b.y - 8, 6);
    this.fx.coins(b.x, b.y, 4);
    this.fx.punch(6, 0.03);
  }

  private collideDrop(d: Drop): void {
    if (d.down) return;
    const cx = Math.max(d.x, Math.min(this.bx, d.x + d.w));
    const cy = Math.max(d.y, Math.min(this.by, d.y + d.h));
    const dx = this.bx - cx;
    const dy = this.by - cy;
    const dist = Math.hypot(dx, dy);
    if (dist >= BALL_R) return;
    d.down = true;
    this.dropsDown += 1;
    this.score += 400 * this.mult;
    this.audio.hit();
    this.fx.burst(d.x + d.w / 2, d.y + d.h / 2, PAL.silver, 8, 160);
    if (this.dropsDown >= 3) {
      this.rampLit = true;
      this.mult = Math.max(this.mult, 3);
      this.audio.skill();
      this.message = "DRAWBRIDGE RAMP LIT — 3X";
      this.messageT = 1.8;
    }
    const nx = dist === 0 ? 0 : dx / dist;
    const ny = dist === 0 ? -1 : dy / dist;
    this.bx += nx * (BALL_R - dist);
    this.by += ny * (BALL_R - dist);
    this.vx = nx * 220;
    this.vy = ny * 220;
  }

  private collideFlipper(f: Flipper): void {
    const tipX = f.px + Math.cos(f.angle) * f.len;
    const tipY = f.py + Math.sin(f.angle) * f.len;
    const hit = closestOnSeg(this.bx, this.by, f.px, f.py, tipX, tipY);
    const dx = this.bx - hit.x;
    const dy = this.by - hit.y;
    const d = Math.hypot(dx, dy);
    const thick = 11;
    if (d >= BALL_R + thick || d === 0) return;
    const nx = dx / d;
    const ny = dy / d;
    this.bx += nx * (BALL_R + thick - d);
    this.by += ny * (BALL_R + thick - d);
    const rx = hit.x - f.px;
    const ry = hit.y - f.py;
    const fvx = -f.omega * ry;
    const fvy = f.omega * rx;
    const rvx = this.vx - fvx;
    const rvy = this.vy - fvy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      this.vx -= 1.6 * vn * nx;
      this.vy -= 1.6 * vn * ny;
      this.vx += fvx * 0.35;
      this.vy += fvy * 0.35;
    }
  }

  private tryRamp(): void {
    if (this.bx > 560 && this.bx < 640 && this.by > 250 && this.by < 340 && this.vy < 0) {
      this.score += 2000 * this.mult;
      this.audio.skill();
      this.fx.float(this.bx, this.by, "DRAWBRIDGE 3X");
      this.fx.coins(this.bx, this.by, 8);
      this.by = 360;
      this.vy = 140;
      this.vx = -220;
    }
  }

  private collideBoss(): void {
    const { x: cx, y: cy } = this.bossCrystal;
    if (!this.collideCircle(cx, cy, 28, 1.1, true)) return;
    const dmg = 1 + (this.charge >= 1 ? 2 : 0);
    this.bossHp -= dmg;
    this.charge = 0;
    this.bossFlash = 0.2;
    this.score += 2500 * this.mult;
    this.audio.shatter();
    this.fx.burst(cx, cy, PAL.cyan, 18, 260);
    this.fx.stars(cx, cy, 7);
    this.fx.punch(12, 0.06);
    this.fx.float(cx, cy + 36, this.charge >= 1 ? "SUPER HIT" : "SOUL HIT");
    if (this.bossHp <= 0) {
      this.bossDown = true;
      this.message = "ARCADE KO!";
      this.messageT = 2;
    }
  }

  frame(viewW: number, viewH: number): { x: number; y: number; w: number; h: number } {
    const short = viewH < 520;
    const padTop = short ? 34 : 62;
    const padBot = short ? 14 : viewW < 700 ? 118 : 28;
    const availH = viewH - padTop - padBot;
    const availW = viewW < viewH ? viewW * 0.98 : Math.min(viewW * 0.46, availH * (TABLE_W / TABLE_H));
    const scale = Math.min(availW / TABLE_W, availH / TABLE_H);
    return {
      x: (viewW - TABLE_W * scale) / 2,
      y: padTop + (availH - TABLE_H * scale) / 2,
      w: TABLE_W * scale,
      h: TABLE_H * scale,
    };
  }

  draw(ctx: CanvasRenderingContext2D, viewW: number, viewH: number): void {
    const { x: ox, y: oy, w } = this.frame(viewW, viewH);
    const scale = w / TABLE_W;

    drawRampartBackdrop(ctx, viewW, viewH, this.time * 12, true);

    ctx.save();
    ctx.translate(ox + (Math.random() - 0.5) * this.fx.shake, oy + (Math.random() - 0.5) * this.fx.shake);
    ctx.scale(scale, scale);

    const field = image("playfield_courtyard.jpg");
    ctx.drawImage(field, 0, 0, TABLE_W, TABLE_H);
    ink(ctx, 6);
    ctx.strokeRect(2, 2, TABLE_W - 4, TABLE_H - 4);

    if (this.cfg.boss) {
      const kingH = 250;
      drawSkeletonKing(ctx, 384, 268, kingH, -1, this.time, 0, true);
      const pulse = 26 + Math.sin(this.time * 7) * 4;
      this.bossCrystal = crystalWorld(384, 268, kingH, -1);
      ctx.beginPath();
      ctx.arc(this.bossCrystal.x, this.bossCrystal.y, pulse, 0, Math.PI * 2);
      ctx.fillStyle = this.bossFlash > 0 ? "rgba(200,251,255,0.85)" : "rgba(62,240,255,0.28)";
      ctx.fill();
      ink(ctx, 3);
      ctx.stroke();
    }

    if (this.rampLit) {
      ctx.fillStyle = "rgba(62,240,255,0.28)";
      ctx.fillRect(556, 248, 78, 86);
      ink(ctx, 2);
      ctx.strokeRect(556, 248, 78, 86);
      comicText(ctx, "3X", 595, 290, 16, PAL.cyanLite, "center");
    }

    for (const s of this.segs) {
      if (s.kind !== "sling") continue;
      ctx.strokeStyle = this.slingFlash > 0 ? PAL.goldLite : "rgba(180,35,58,0.0)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }

    for (const b of this.bumpers) {
      const pulse = 1 + b.flash * 1.8;
      drawSprite(ctx, "bumper_mushroom.png", b.x, b.y + b.r * 0.95, b.r * 2.45 * pulse, {
        anchor: "feet",
      });
    }

    for (const d of this.drops) {
      if (d.down) continue;
      roundRect(ctx, d.x, d.y, d.w, d.h, 4);
      ctx.fillStyle = PAL.silver;
      ctx.fill();
      ink(ctx, 3);
      ctx.stroke();
      ctx.fillStyle = PAL.crimson;
      ctx.fillRect(d.x + 4, d.y + 10, d.w - 8, 10);
      ink(ctx, 2);
      ctx.strokeRect(d.x + 4, d.y + 10, d.w - 8, 10);
    }

    this.drawFlipper(ctx, this.flipL);
    this.drawFlipper(ctx, this.flipR);

    if (this.centerPostT > 0) {
      ctx.fillStyle = PAL.silver;
      ctx.fillRect(376, 956, 16, 48);
      ink(ctx, 3);
      ctx.strokeRect(376, 956, 16, 48);
    }

    const plungerH = 28 + this.plunger * 54;
    ctx.fillStyle = PAL.silverDark;
    ctx.fillRect(LANE_X - 12, 800 - this.plunger * 54, 24, plungerH);
    ink(ctx, 3);
    ctx.strokeRect(LANE_X - 12, 800 - this.plunger * 54, 24, plungerH);
    ctx.fillStyle = PAL.crimson;
    ctx.fillRect(LANE_X - 8, 806 - this.plunger * 54, 16, 8);

    if (this.live) drawCyanTrail(ctx, this.trail);
    drawSprite(ctx, "knight_ball.png", this.bx, this.by, BALL_DIAMETER, {
      anchor: "center",
      rotation: this.spin,
    });

    this.fx.draw(ctx);
    ctx.restore();

    comicText(ctx, this.cfg.title, 16, 22, 16, PAL.goldLite, "left");
    comicText(ctx, `SCORE ${Math.floor(this.score)} / ${this.cfg.target}`, viewW / 2, 22, 16, PAL.white, "center");
    if (this.cfg.boss) {
      comicText(ctx, `KING ${Math.max(0, this.bossHp)}`, viewW - 16, 22, 16, PAL.cyanLite, "right");
    }
    if (this.tilted) comicText(ctx, "TILT", viewW / 2, viewH * 0.5, 42, PAL.crimsonLite, "center");
    if (this.messageT > 0) comicText(ctx, this.message, viewW / 2, 48, 16, PAL.cyanLite, "center");
    if (!this.live && !this.drained) {
      comicText(ctx, "HOLD SHOOT / SPACE  •  RELEASE TO LAUNCH", viewW / 2, viewH - 28, 13, PAL.white, "center");
    }

    ctx.fillStyle = "#1a120c";
    ctx.fillRect(16, 36, 90, 10);
    ctx.fillStyle = this.tilt > 0.75 ? PAL.crimson : PAL.gold;
    ctx.fillRect(16, 36, 90 * this.tilt, 10);
  }

  private drawFlipper(ctx: CanvasRenderingContext2D, f: Flipper): void {
    ctx.save();
    ctx.translate(f.px, f.py);
    ctx.rotate(f.angle);
    roundRect(ctx, -4, -11, f.len + 8, 22, 11);
    const metal = ctx.createLinearGradient(0, -11, 0, 11);
    metal.addColorStop(0, "#f4f7fb");
    metal.addColorStop(0.45, "#c5ced8");
    metal.addColorStop(1, "#7d8794");
    ctx.fillStyle = metal;
    ctx.fill();
    ink(ctx, 4);
    ctx.stroke();
    ctx.fillStyle = PAL.crimson;
    roundRect(ctx, 10, -5, f.len - 22, 10, 5);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = PAL.silver;
    ctx.fill();
    ink(ctx, 3);
    ctx.stroke();
    ctx.fillStyle = PAL.crimson;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function crystalWorld(
  x: number,
  feetY: number,
  h: number,
  facing: number,
): { x: number; y: number } {
  const img = image("boss_skeleton_king.png");
  const w = h * (img.naturalWidth / img.naturalHeight);
  const localX = (157.8 / img.naturalWidth - 0.5) * w;
  const localY = (122.3 / img.naturalHeight) * h;
  return {
    x: x + (facing < 0 ? -localX : localX),
    y: feetY - h + localY,
  };
}

function closestOnSeg(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): { x: number; y: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return { x: x1 + t * dx, y: y1 + t * dy };
}
