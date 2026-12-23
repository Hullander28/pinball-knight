import { AudioBus } from "./audio";
import { PAL, comicText, drawBanner, drawSkeletonKing, ink, roundRect } from "./draw";
import { Fx } from "./fx";
import { Input } from "./input";

export const TABLE_W = 420;
export const TABLE_H = 840;
export const BALL_DIAMETER = TABLE_W * 0.045;
export const BALL_R = BALL_DIAMETER / 2;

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

export class PinballMode {
  bx = 392;
  by = 760;
  vx = 0;
  vy = 0;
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
  readonly fx = new Fx();

  segs: Seg[] = [];
  bumpers: Bumper[] = [];
  drops: Drop[] = [];
  flipL: Flipper;
  flipR: Flipper;
  slingFlash = 0;

  constructor(
    private audio: AudioBus,
    public cfg: PinballConfig,
  ) {
    this.mult = cfg.startMult;
    this.buildTable();
    this.flipL = {
      px: 108,
      py: 742,
      len: 64,
      rest: 0.5,
      active: -0.5,
      angle: 0.5,
      omega: 0,
      side: -1,
    };
    this.flipR = {
      px: 278,
      py: 742,
      len: 64,
      rest: Math.PI - 0.5,
      active: Math.PI + 0.5,
      angle: Math.PI - 0.5,
      omega: 0,
      side: 1,
    };
    this.resetBall();
  }

  private buildTable(): void {
    const W = TABLE_W;
    const H = TABLE_H;
    this.segs = [
      { x1: 18, y1: 70, x2: 18, y2: 700, bounce: 0.55, kind: "rail" },
      { x1: 18, y1: 70, x2: 70, y2: 28, bounce: 0.5, kind: "rail" },
      { x1: 70, y1: 28, x2: 330, y2: 28, bounce: 0.5, kind: "rail" },
      { x1: 330, y1: 28, x2: 368, y2: 70, bounce: 0.45, kind: "rail" },
      { x1: 368, y1: 70, x2: 368, y2: 250, bounce: 0.4, kind: "rail" },
      { x1: 402, y1: 70, x2: 402, y2: 800, bounce: 0.35, kind: "rail" },
      { x1: 368, y1: 70, x2: 402, y2: 70, bounce: 0.3, kind: "rail" },
      { x1: 18, y1: 700, x2: 92, y2: 790, bounce: 0.4, kind: "rail" },
      { x1: 368, y1: 700, x2: 300, y2: 790, bounce: 0.4, kind: "rail" },
      { x1: 92, y1: 790, x2: 92, y2: 830, bounce: 0.2, kind: "wall" },
      { x1: 300, y1: 790, x2: 300, y2: 830, bounce: 0.2, kind: "wall" },
      { x1: 70, y1: 620, x2: 108, y2: 730, bounce: 1.15, kind: "sling" },
      { x1: 318, y1: 620, x2: 278, y2: 730, bounce: 1.15, kind: "sling" },
      { x1: 70, y1: 620, x2: 48, y2: 700, bounce: 0.4, kind: "wall" },
      { x1: 318, y1: 620, x2: 340, y2: 700, bounce: 0.4, kind: "wall" },
    ];
    this.bumpers = [
      { x: 140, y: 210, r: 26, flash: 0 },
      { x: 230, y: 190, r: 26, flash: 0 },
      { x: 300, y: 230, r: 26, flash: 0 },
      { x: 175, y: 290, r: 26, flash: 0 },
      { x: 255, y: 300, r: 26, flash: 0 },
    ];
    this.drops = [
      { x: 78, y: 360, w: 16, h: 42, down: false },
      { x: 108, y: 360, w: 16, h: 42, down: false },
      { x: 138, y: 360, w: 16, h: 42, down: false },
    ];
    void W;
    void H;
  }

  resetBall(): void {
    this.bx = 385;
    this.by = 760;
    this.vx = 0;
    this.vy = 0;
    this.live = false;
    this.plunger = 0;
    this.charging = false;
    this.tilted = false;
    this.tilt = 0;
    this.centerPostUsed = false;
    this.centerPostT = 0;
    this.skillDone = false;
    this.drained = false;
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
        const power = 1280 + this.plunger * 520;
        this.vy = -power;
        this.vx = -30;
        this.live = true;
        this.charging = false;
        this.audio.plunger();
        this.skillWindow = 1.6;
        if (this.plunger > 0.72 && this.plunger < 0.92) {
          this.score += 1500 * this.mult;
          this.skillDone = true;
          this.audio.skill();
          this.fx.float(210, 400, "SKILL SHOT!", PAL.cyanLite);
          this.message = "SKILL SHOT BONUS";
          this.messageT = 1.4;
        }
        this.plunger = 0;
      }
      return this.checkEnd();
    }

    if (input.nudgePressed && !this.tilted) {
      this.vx += (Math.random() - 0.5) * 80;
      this.vy -= 40;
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

    if (this.by > TABLE_H + 20 && this.drainLock <= 0) {
      if (this.bx > 360) {
        // Fell back down the shooter lane: reload without losing a life.
        this.resetBall();
      } else if (this.cfg.centerPost && !this.centerPostUsed && this.bx > 150 && this.bx < 250) {
        this.centerPostUsed = true;
        this.centerPostT = 1.4;
        this.by = 760;
        this.vy = -420;
        this.vx *= 0.4;
        this.audio.bumper();
        this.fx.float(210, 700, "CENTER POST");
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
    this.vy += 980 * dt;
    this.vx *= 0.999;
    this.vy *= 0.999;
    const max = 1900 * this.cfg.ballSpeed;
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
      this.collideCircle(193, 790, 10, 0.8, false);
    }
    if (this.rampLit) this.tryRamp();
    if (this.cfg.boss) this.collideBoss();

    // plunger lane divider
    if (this.bx > 368 && this.by > 250) {
      this.collideSeg({ x1: 368, y1: 250, x2: 368, y2: 800, bounce: 0.3 });
    }
    // Shooter-lane exit: kick the ball left onto the playfield once it clears the gate.
    if (this.live && this.bx > 348 && this.by < 240) {
      this.vx = Math.min(this.vx, -320);
      this.bx = Math.min(this.bx, 340);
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
        this.slingFlash = 0.1;
        this.audio.bumper();
        this.fx.burst(hit.x, hit.y, PAL.gold, 6, 140);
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
        this.vx += nx * 220;
        this.vy += ny * 220;
      }
    }
    return true;
  }

  private collideBumper(b: Bumper): void {
    if (!this.collideCircle(b.x, b.y, b.r, 0.9, true)) return;
    b.flash = 0.12;
    this.score += 250 * this.mult;
    this.charge = Math.min(1, this.charge + 0.18);
    this.audio.bumper();
    this.fx.burst(b.x, b.y, PAL.mushroomLite, 10, 180);
    this.fx.coins(b.x, b.y, 3);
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
    this.vx = nx * 180;
    this.vy = ny * 180;
  }

  private collideFlipper(f: Flipper): void {
    const tipX = f.px + Math.cos(f.angle) * f.len;
    const tipY = f.py + Math.sin(f.angle) * f.len;
    const hit = closestOnSeg(this.bx, this.by, f.px, f.py, tipX, tipY);
    const dx = this.bx - hit.x;
    const dy = this.by - hit.y;
    const d = Math.hypot(dx, dy);
    const thick = 8;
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
    if (this.bx > 300 && this.bx < 350 && this.by > 120 && this.by < 180 && this.vy < 0) {
      this.score += 2000 * this.mult;
      this.audio.skill();
      this.fx.float(this.bx, this.by, "DRAWBRIDGE 3X");
      this.fx.coins(this.bx, this.by, 8);
      this.by = 200;
      this.vy = 120;
      this.vx = -180;
    }
  }

  private collideBoss(): void {
    const cx = 210;
    const cy = 78;
    if (!this.collideCircle(cx, cy, 22, 1.1, true)) return;
    const dmg = 1 + (this.charge >= 1 ? 2 : 0);
    this.bossHp -= dmg;
    this.charge = 0;
    this.bossFlash = 0.2;
    this.score += 2500 * this.mult;
    this.audio.shatter();
    this.fx.burst(cx, cy, PAL.cyan, 18, 240);
    this.fx.punch(12, 0.06);
    this.fx.float(cx, cy + 30, this.charge >= 1 ? "SUPER HIT" : "SOUL HIT");
    if (this.bossHp <= 0) {
      this.bossDown = true;
      this.message = "ARCADE KO!";
      this.messageT = 2;
    }
  }

  draw(ctx: CanvasRenderingContext2D, viewW: number, viewH: number): void {
    const short = viewH < 520;
    const padTop = short ? 34 : 62;
    const padBot = short ? 14 : viewW < 700 ? 118 : 28;
    const availH = viewH - padTop - padBot;
    const availW = viewW < viewH ? viewW * 0.96 : Math.min(viewW * 0.42, availH * (TABLE_W / TABLE_H));
    const scale = Math.min(availW / TABLE_W, availH / TABLE_H);
    const ox = (viewW - TABLE_W * scale) / 2;
    const oy = padTop + (availH - TABLE_H * scale) / 2;

    const sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, "#3aa0ff");
    sky.addColorStop(0.42, "#f0c98a");
    sky.addColorStop(1, "#8a5a32");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);
    // Courtyard side panels so landscape tables sit in a castle yard.
    ctx.fillStyle = "rgba(90, 58, 32, 0.28)";
    ctx.fillRect(0, viewH * 0.55, viewW, viewH * 0.45);
    ctx.fillStyle = PAL.banner;
    ctx.fillRect(18, 70, 28, 90);
    ctx.fillRect(viewW - 46, 70, 28, 90);
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(26, 86, 12, 10);
    ctx.fillRect(viewW - 38, 86, 12, 10);

    ctx.save();
    ctx.translate(ox + (Math.random() - 0.5) * this.fx.shake, oy + (Math.random() - 0.5) * this.fx.shake);
    ctx.scale(scale, scale);

    // cabinet
    roundRect(ctx, 0, 0, TABLE_W, TABLE_H, 18);
    ctx.fillStyle = "#2a4d9b";
    ctx.fill();
    ink(ctx, 5);
    ctx.stroke();

    // playfield stone
    ctx.fillStyle = PAL.stone;
    ctx.fillRect(18, 28, 384, 800);
    ctx.strokeStyle = PAL.mortar;
    ctx.lineWidth = 1.5;
    for (let y = 40; y < 820; y += 22) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(402, y);
      ctx.stroke();
      const off = ((y / 22) | 0) % 2 === 0 ? 0 : 16;
      for (let x = 18 + off; x < 402; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, Math.min(820, y + 22));
        ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(255, 226, 122, 0.12)";
    ctx.fillRect(18, 28, 384, 800);

    drawBanner(ctx, 28, 40, 70, this.time);
    drawBanner(ctx, 300, 40, 70, this.time);

    if (this.cfg.boss) {
      drawSkeletonKing(ctx, 210, 118, 90, 1, this.time, 0, true);
      ctx.beginPath();
      ctx.arc(210, 78, 22, 0, Math.PI * 2);
      ctx.fillStyle = this.bossFlash > 0 ? PAL.cyanLite : PAL.cyan;
      ctx.fill();
      ink(ctx, 3);
      ctx.stroke();
      comicText(ctx, "SOUL", 210, 78, 10, PAL.ink, "center");
    } else {
      comicText(ctx, "CASTLE COURTYARD", 210, 58, 16, PAL.goldLite, "center");
    }

    // ramp
    ctx.fillStyle = this.rampLit ? "rgba(62,240,255,0.35)" : "rgba(40,30,20,0.25)";
    ctx.fillRect(300, 120, 50, 70);
    ink(ctx, 2);
    ctx.strokeRect(300, 120, 50, 70);
    comicText(ctx, this.rampLit ? "RAMP 3X" : "RAMP", 325, 155, 10, PAL.white, "center");

    for (const s of this.segs) {
      ctx.strokeStyle = s.kind === "sling" ? (this.slingFlash > 0 ? PAL.goldLite : PAL.crimson) : PAL.gold;
      ctx.lineWidth = s.kind === "sling" ? 8 : 6;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const b of this.bumpers) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = b.flash > 0 ? PAL.mushroomLite : PAL.mushroom;
      ctx.fill();
      ink(ctx, 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = PAL.gold;
      ctx.fill();
      ctx.fillStyle = PAL.white;
      ctx.beginPath();
      ctx.arc(b.x - 6, b.y - 4, 3, 0, Math.PI * 2);
      ctx.arc(b.x + 5, b.y - 2, 2.5, 0, Math.PI * 2);
      ctx.arc(b.x, b.y + 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const d of this.drops) {
      if (d.down) continue;
      ctx.fillStyle = PAL.silver;
      ctx.fillRect(d.x, d.y, d.w, d.h);
      ink(ctx, 2);
      ctx.strokeRect(d.x, d.y, d.w, d.h);
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(d.x + 3, d.y + 8, d.w - 6, 8);
    }

    this.drawFlipper(ctx, this.flipL);
    this.drawFlipper(ctx, this.flipR);

    if (this.centerPostT > 0) {
      ctx.fillStyle = PAL.silver;
      ctx.fillRect(188, 770, 10, 36);
      ink(ctx, 2);
      ctx.strokeRect(188, 770, 10, 36);
    }

    // plunger
    ctx.fillStyle = PAL.silverDark;
    ctx.fillRect(376, 800 - this.plunger * 40, 16, 18 + this.plunger * 40);
    ink(ctx, 2);
    ctx.strokeRect(376, 800 - this.plunger * 40, 16, 18 + this.plunger * 40);
    ctx.strokeStyle = PAL.silver;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      ctx.moveTo(378, 790 - i * 8);
      ctx.lineTo(390, 786 - i * 8);
    }
    ctx.stroke();

    // ball — diameter is 4.5% of table width
    ctx.save();
    ctx.translate(this.bx, this.by);
    ctx.rotate(this.time * 8);
    ctx.beginPath();
    ctx.arc(0, 0, BALL_R, 0, Math.PI * 2);
    ctx.fillStyle = PAL.crimson;
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();
    ctx.strokeStyle = PAL.silver;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, BALL_R * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PAL.cyan;
    ctx.fillRect(-BALL_R * 0.45, -BALL_R * 0.18, BALL_R * 0.9, BALL_R * 0.28);
    ctx.restore();

    if (this.live) {
      ctx.strokeStyle = "rgba(62,240,255,0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.bx, this.by);
      ctx.lineTo(this.bx - this.vx * 0.03, this.by - this.vy * 0.03);
      ctx.stroke();
    }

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

    // tilt meter
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(16, 36, 90, 10);
    ctx.fillStyle = this.tilt > 0.75 ? PAL.crimson : PAL.gold;
    ctx.fillRect(16, 36, 90 * this.tilt, 10);
  }

  private drawFlipper(ctx: CanvasRenderingContext2D, f: Flipper): void {
    ctx.save();
    ctx.translate(f.px, f.py);
    ctx.rotate(f.angle);
    roundRect(ctx, 0, -8, f.len, 16, 8);
    ctx.fillStyle = PAL.crimson;
    ctx.fill();
    ink(ctx, 3);
    ctx.stroke();
    ctx.fillStyle = PAL.silver;
    ctx.fillRect(8, -4, f.len - 18, 8);
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fillStyle = PAL.silverDark;
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();
    ctx.restore();
  }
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
