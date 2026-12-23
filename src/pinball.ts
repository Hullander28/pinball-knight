import { AudioBus } from "./audio";
import { image } from "./assets";
import {
  PAL,
  comicText,
  comicTextFit,
  drawCyanTrail,
  drawRampartBackdrop,
  drawWorldBoss,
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
const PHYSICS_STEPS = 6;

const SLING_L: [number, number][] = [
  [108, 748],
  [198, 838],
  [116, 850],
];
const SLING_R: [number, number][] = [
  [660, 748],
  [570, 838],
  [652, 850],
];

export function safeInsets(): { top: number; bot: number; left: number; right: number } {
  if (typeof document === "undefined") return { top: 0, bot: 0, left: 0, right: 0 };
  const cs = getComputedStyle(document.documentElement);
  return {
    top: parseFloat(cs.getPropertyValue("--sat")) || 0,
    bot: parseFloat(cs.getPropertyValue("--sab")) || 0,
    left: parseFloat(cs.getPropertyValue("--sal")) || 0,
    right: parseFloat(cs.getPropertyValue("--sar")) || 0,
  };
}

export function hudBarHeight(viewH: number): number {
  return (viewH < 520 ? 46 : 54) + safeInsets().top;
}

export function pinballChrome(viewW: number, viewH: number): { padTop: number; padBot: number; padSide: number } {
  const short = viewH < 520;
  const portrait = viewH >= viewW;
  const inset = safeInsets();
  const bannerStrip = portrait && viewW < 700 ? 28 : 8;
  return {
    padTop: hudBarHeight(viewH) + bannerStrip,
    padBot: (portrait && viewW < 700 ? 158 : short ? 8 : 18) + inset.bot,
    padSide: (portrait ? 2 : short ? 100 : 20) + Math.max(inset.left, inset.right),
  };
}

export type WorldId = 1 | 2 | 3;

export interface PinballConfig {
  title: string;
  target: number;
  boss: boolean;
  world: WorldId;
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

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  trail: { x: number; y: number }[];
  live: boolean;
  held: boolean;
  enteredPlay: boolean;
  orbit: number;
  orbitDir: number;
  fireT: number;
  stuckT: number;
  lastX: number;
  lastY: number;
}

interface LockTarget {
  x: number;
  y: number;
  lit: boolean;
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

function isBannerText(text: string): boolean {
  return /^(WARNING!|DANGER!|TILT!|SKILL SHOT|MULTIBALL|ARCADE KO|[0-9]X ORBIT)/.test(text);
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
  nudgeStrikes = 0;
  nudgeCool = 0;
  skillHit = false;
  skillTarget = { x: 384, y: 196 };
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
  slingFlashL = 0;
  slingFlashR = 0;
  slingHits = 0;
  slingCd = 0;
  orbitCd = 0;
  private activeBall: Ball | null = null;
  balls: Ball[] = [];
  locks: LockTarget[] = [];
  multiball = false;
  orbitMult = 1;
  anvilHits = 0;
  kickbackT = 0;
  shieldHp = 2;
  bossCrystal = { x: 384, y: 168 };
  private launchedThisFrame = false;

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
    this.bossCrystal = this.weakPoint();
    this.skillTarget = cfg.boss ? { x: 168, y: 236 } : { x: 384, y: 196 };
    this.locks = [
      { x: 586, y: 430, lit: false },
      { x: 586, y: 508, lit: false },
      { x: 586, y: 586, lit: false },
    ];
    if (this.cfg.world === 2) {
      this.drops = [
        { x: 96, y: 478, w: 40, h: 68, down: false },
        { x: 144, y: 478, w: 40, h: 68, down: false },
        { x: 192, y: 478, w: 40, h: 68, down: false },
      ];
    }
    if (this.cfg.world === 3) {
      this.drops = [
        { x: 108, y: 488, w: 28, h: 62, down: false },
        { x: 146, y: 488, w: 28, h: 62, down: false },
        { x: 184, y: 488, w: 28, h: 62, down: false },
      ];
    }
    if (this.cfg.boss) {
      for (const bumper of this.bumpers) bumper.y += 78;
    }
    this.resetBall();
  }

  private scoreMult(): number {
    return this.mult * this.orbitMult * (this.multiball ? 2 : 1);
  }

  private weakPoint(): { x: number; y: number } {
    // Boss sprites face left and are drawn unflipped on the pinball table.
    if (this.cfg.world === 1) return spritePoint("boss_goblin_king.png", 384, 304, 276, 1, 218.5 / 384, 129.6 / 349);
    if (this.cfg.world === 2) return spritePoint("boss_magma_golem.png", 384, 304, 276, 1, 0.547, 0.328);
    return crystalWorld(384, 304, 276, 1);
  }

  ballCount(): number {
    return this.balls.filter((ball) => ball.live || ball.held).length;
  }

  launchForTest(): void {
    const ball = this.balls[0];
    if (!ball) return;
    this.pullBall(ball);
    ball.held = false;
    ball.live = true;
    ball.vy = -1900;
    ball.enteredPlay = false;
    this.live = true;
    this.skillWindow = 3.5;
    this.skillDone = false;
    this.skillHit = false;
    this.pushBall(ball);
  }

  nudgeForTest(): void {
    this.applyNudge();
  }

  skillShotForTest(): void {
    const ball = this.balls.find((item) => item.live) ?? this.balls[0];
    if (!ball) return;
    ball.held = false;
    ball.live = true;
    ball.enteredPlay = true;
    ball.x = this.skillTarget.x;
    ball.y = this.skillTarget.y;
    ball.vx = 40;
    ball.vy = -20;
    this.live = true;
    this.skillWindow = 3.5;
    this.skillDone = false;
    this.pullBall(ball);
    this.trySkillShot();
    this.pushBall(ball);
  }

  private applyNudge(): void {
    if (this.tilted || !this.balls.some((ball) => ball.live)) return;
    this.nudgeStrikes += 1;
    this.nudgeCool = 1.7;
    this.tilt = Math.min(1, this.nudgeStrikes / 3);
    this.fx.shake = 16;
    this.fx.punch(12, 0.03);
    this.audio.kick();
    for (const ball of this.balls) {
      if (!ball.live) continue;
      const dir = ball.x < 384 ? 1 : -1;
      ball.vx += dir * 78 + (Math.random() - 0.5) * 36;
      ball.vy -= 86;
    }
    if (this.nudgeStrikes === 1) {
      this.callout("WARNING!", 1.1);
    } else if (this.nudgeStrikes === 2) {
      this.callout("DANGER!", 1.1);
    } else {
      this.tilted = true;
      this.tilt = 1;
      this.audio.tilt();
      this.callout("TILT!", 2.2);
    }
  }

  private callout(text: string, duration: number): void {
    this.message = text;
    this.messageT = duration;
    this.fx.floaters = this.fx.floaters.filter((floater) => !isBannerText(floater.text));
  }

  private trySkillShot(): void {
    if (this.skillWindow <= 0 || this.skillDone || !this.live) return;
    const dx = this.bx - this.skillTarget.x;
    const dy = this.by - this.skillTarget.y;
    const inGate = this.by > 150 && this.by < 250 && this.bx > 200 && this.bx < 560 && !this.cfg.boss;
    if (Math.hypot(dx, dy) > 34 && !inGate) return;
    this.skillDone = true;
    this.skillHit = true;
    this.skillWindow = 0;
    this.score += 1500 * this.scoreMult();
    this.audio.skill();
    this.fx.punch(10, 0.05);
    this.fx.stars(this.skillTarget.x, this.skillTarget.y, 8);
    this.callout("SKILL SHOT! +1500", 1.8);
    const lock = this.locks.find((item) => !item.lit);
    if (lock) {
      lock.lit = true;
      this.fx.float(lock.x, lock.y - 18, "LOCK");
      if (this.locks.every((item) => item.lit)) this.startMultiball();
    }
  }

  beginMultiball(): void {
    for (const lock of this.locks) lock.lit = true;
    this.startMultiball();
  }

  forceOrbit(): void {
    this.completeOrbit();
  }

  drainOneForTest(): void {
    const ball = this.balls.find((item) => item.live);
    if (!ball) return;
    ball.enteredPlay = true;
    ball.x = 384;
    ball.y = TABLE_H + 40;
    this.drainBall(ball);
    this.balls = this.balls.filter((item) => item.live || item.held);
    if (this.multiball && this.ballCount() <= 1) this.multiball = this.ballCount() > 1;
    if (this.balls.length === 0) {
      this.drained = true;
      this.live = false;
    } else {
      this.syncPrimary();
    }
  }

  orbitShotForTest(): void {
    const ball = this.balls[0];
    if (!ball) return;
    ball.held = false;
    ball.live = true;
    ball.enteredPlay = true;
    ball.x = 150;
    ball.y = 236;
    ball.vx = 720;
    ball.vy = -40;
    ball.orbit = 0;
    ball.orbitDir = 0;
    this.live = true;
    this.syncPrimary();
  }

  forceSling(): void {
    const ball = this.balls.find((item) => item.live) ?? this.balls[0];
    if (!ball) return;
    ball.held = false;
    ball.live = true;
    ball.enteredPlay = true;
    ball.x = 214;
    ball.y = 808;
    ball.vx = -420;
    ball.vy = -80;
    this.live = true;
    this.syncPrimary();
  }

  private buildTable(): void {
    this.segs = [
      ...poly(
        [
          [54, 268],
          [46, 360],
          [40, 500],
          [42, 640],
          [52, 700],
          [64, 736],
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
          [648, 700],
          [656, 736],
        ],
        0.42,
        "rail",
      ),
      { x1: 64, y1: 736, x2: 108, y2: 748, bounce: 0.4, kind: "wall" },
      { x1: 656, y1: 736, x2: 660, y2: 748, bounce: 0.4, kind: "wall" },
      ...poly(
        [
          [116, 850],
          [148, 892],
          [196, 918],
          [236, 948],
        ],
        0.38,
        "wall",
      ),
      ...poly(
        [
          [652, 850],
          [620, 892],
          [572, 918],
          [532, 948],
        ],
        0.38,
        "wall",
      ),
      ...poly(
        [
          [108, 748],
          [153, 793],
          [198, 838],
        ],
        1.2,
        "sling",
      ),
      ...poly(
        [
          [660, 748],
          [615, 793],
          [570, 838],
        ],
        1.2,
        "sling",
      ),
      ...poly(SLING_L, 0.42, "wall"),
      ...poly(SLING_R, 0.42, "wall"),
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
      ...poly(
        [
          [118, 304],
          [176, 262],
          [250, 236],
          [320, 224],
          [384, 220],
          [450, 226],
          [518, 242],
          [572, 268],
          [608, 304],
        ],
        0.4,
        "rail",
      ),
    ];
    this.bumpers = [
      { x: 230, y: 338, r: 34, flash: 0 },
      { x: 360, y: 318, r: 34, flash: 0 },
      { x: 500, y: 342, r: 34, flash: 0 },
      { x: 286, y: 418, r: 34, flash: 0 },
      { x: 430, y: 428, r: 34, flash: 0 },
    ];
    this.drops = [
      { x: 118, y: 500, w: 22, h: 54, down: false },
      { x: 152, y: 500, w: 22, h: 54, down: false },
      { x: 186, y: 500, w: 22, h: 54, down: false },
    ];
  }

  resetBall(): void {
    this.balls = [{
      x: LANE_X,
      y: LANE_SPAWN_Y,
      vx: 0,
      vy: 0,
      spin: 0,
      trail: [],
      live: false,
      held: true,
      enteredPlay: false,
      orbit: 0,
      orbitDir: 0,
      fireT: 0,
      stuckT: 0,
      lastX: LANE_X,
      lastY: LANE_SPAWN_Y,
    }];
    this.multiball = false;
    this.kickbackT = this.cfg.world === 3 ? 8 : 0;
    this.syncPrimary();
    this.plunger = 0;
    this.charging = false;
    this.tilted = false;
    this.tilt = 0;
    this.nudgeStrikes = 0;
    this.nudgeCool = 0;
    this.centerPostUsed = false;
    this.centerPostT = 0;
    this.skillDone = false;
    this.skillHit = false;
    this.skillWindow = 0;
    this.drained = false;
    this.message = "";
    this.messageT = 0;
  }

  private pullBall(ball: Ball): void {
    this.bx = ball.x;
    this.by = ball.y;
    this.vx = ball.vx;
    this.vy = ball.vy;
    this.spin = ball.spin;
    this.trail = ball.trail;
    this.live = ball.live;
    this.enteredPlay = ball.enteredPlay;
  }

  private pushBall(ball: Ball): void {
    ball.x = this.bx;
    ball.y = this.by;
    ball.vx = this.vx;
    ball.vy = this.vy;
    ball.spin = this.spin;
    ball.trail = this.trail;
    ball.live = this.live;
    ball.enteredPlay = this.enteredPlay;
  }

  private syncPrimary(): void {
    const ball = this.balls.find((item) => item.live) ?? this.balls[0];
    if (!ball) return;
    this.pullBall(ball);
  }

  update(dt: number, input: Input): PinballResult {
    this.time += dt;
    this.launchedThisFrame = false;
    this.fx.update(dt);
    this.messageT = Math.max(0, this.messageT - dt);
    this.bossFlash = Math.max(0, this.bossFlash - dt);
    this.slingFlashL = Math.max(0, this.slingFlashL - dt);
    this.slingFlashR = Math.max(0, this.slingFlashR - dt);
    this.slingCd = Math.max(0, this.slingCd - dt);
    this.orbitCd = Math.max(0, this.orbitCd - dt);
    this.drainLock = Math.max(0, this.drainLock - dt);
    this.skillWindow = Math.max(0, this.skillWindow - dt);
    this.centerPostT = Math.max(0, this.centerPostT - dt);
    this.kickbackT = Math.max(0, this.kickbackT - dt);
    for (const b of this.bumpers) b.flash = Math.max(0, b.flash - dt);
    if (this.cfg.boss && this.cfg.world === 1) {
      for (let i = 0; i < this.bumpers.length; i++) {
        const b = this.bumpers[i];
        b.x = Math.max(180, Math.min(540, b.x + Math.sin(this.time * 1.4 + i) * 18 * dt));
        b.y = Math.max(330, Math.min(520, b.y + Math.cos(this.time * 1.1 + i) * 12 * dt));
      }
    }

    if (this.fx.hitstop > 0) return this.result();

    this.updateFlippers(dt, input);

    const held = this.balls.find((ball) => ball.held);
    if (held) {
      this.pullBall(held);
      if (input.plunger) {
        this.charging = true;
        this.plunger = Math.min(1, this.plunger + dt * 0.85);
      } else if (input.plungerPressed) {
        this.charging = true;
        this.plunger = Math.max(this.plunger, 0.42);
      }
      const tapLaunch = input.plungerPressed && !input.plunger;
      const released = !input.plunger && (this.charging || tapLaunch || input.plungerReleased);
      if (released) {
        const power = 1760 + Math.max(this.plunger, tapLaunch ? 0.46 : 0.38) * 640;
        this.vy = -power;
        this.vx = -20;
        this.live = true;
        held.held = false;
        held.live = true;
        this.charging = false;
        this.launchedThisFrame = true;
        this.audio.plunger();
        this.skillWindow = 3.5;
        this.skillDone = false;
        this.skillHit = false;
        this.callout("SKILL SHOT!", 1.2);
        this.plunger = 0;
      }
      this.pushBall(held);
    }

    const spaceNudge = input.plungerPressed && !this.launchedThisFrame && !this.balls.some((ball) => ball.held);
    if ((input.nudgePressed || spaceNudge) && !this.tilted && this.balls.some((ball) => ball.live)) {
      this.applyNudge();
    }
    this.nudgeCool = Math.max(0, this.nudgeCool - dt);
    if (this.nudgeCool <= 0 && this.nudgeStrikes > 0 && !this.tilted) {
      this.nudgeStrikes = 0;
      this.tilt = 0;
    } else if (!this.tilted) {
      this.tilt = Math.max(0, this.nudgeStrikes / 3);
    }

    for (const ball of this.balls) {
      if (!ball.live) continue;
      this.activeBall = ball;
      this.pullBall(ball);
      const steps = PHYSICS_STEPS;
      const sdt = dt / steps;
      for (let i = 0; i < steps; i++) this.step(sdt);
      this.guardStuck(ball, dt);
      this.spin += (this.vx * dt) / BALL_R;
      this.trail.push({ x: this.bx, y: this.by });
      if (this.trail.length > 12) this.trail.shift();
      if (this.bx < 640) this.enteredPlay = true;
      ball.fireT = Math.max(0, ball.fireT - dt);
      this.trackOrbit(ball);
      this.trySkillShot();
      this.pushBall(ball);
      if (ball.y > TABLE_H + 18 && this.drainLock <= 0) this.drainBall(ball);
    }

    this.balls = this.balls.filter((ball) => ball.live || ball.held);
    if (this.multiball && this.ballCount() <= 1) this.multiball = false;
    if (this.balls.length === 0) {
      this.drained = true;
      this.live = false;
    } else {
      this.syncPrimary();
    }

    if (this.score >= this.cfg.target && !this.cfg.boss && !this.cleared) {
      this.cleared = true;
      this.callout("GATE UNLOCKED", 2);
    }
    if (this.cfg.boss && this.bossHp <= 0) {
      this.bossDown = true;
      this.cleared = true;
    }
    return this.checkEnd();
  }

  private drainBall(ball: Ball): void {
    if (!ball.enteredPlay && ball.x > 650) {
      ball.held = true;
      ball.live = false;
      ball.x = LANE_X;
      ball.y = LANE_SPAWN_Y;
      ball.vx = 0;
      ball.vy = 0;
      return;
    }
    if (this.cfg.world === 3 && this.kickbackT > 0 && ball.x < 120) {
      ball.y = 860;
      ball.vy = -780;
      ball.vx = 220;
      this.kickbackT = 0;
      this.audio.kick();
      this.fx.float(80, 820, "FROST KICKBACK");
      return;
    }
    if (this.cfg.centerPost && !this.centerPostUsed && ball.x > DRAIN_L && ball.x < DRAIN_R && this.ballCount() <= 1) {
      this.centerPostUsed = true;
      this.centerPostT = 1.4;
      ball.y = 900;
      ball.vy = -520;
      ball.vx *= 0.4;
      this.audio.bumper();
      this.fx.float(384, 860, "CENTER POST");
      return;
    }
    ball.live = false;
    this.audio.drain();
  }

  private trackOrbit(ball: Ball): void {
    if (this.by > 318 || this.by < 150) {
      if (this.by > 360) {
        ball.orbit = 0;
        ball.orbitDir = 0;
      }
      return;
    }
    if (ball.orbit === 0 && this.bx < 200 && this.vx > 20) {
      ball.orbit = 1;
      ball.orbitDir = 1;
    } else if (ball.orbit === 0 && this.bx > 540 && this.vx < -20) {
      ball.orbit = 1;
      ball.orbitDir = -1;
    } else if (ball.orbit === 1 && this.bx > 300 && this.bx < 470) {
      ball.orbit = 2;
    } else if (ball.orbit === 2 && ball.orbitDir > 0 && this.bx > 540 && this.vx > 0) {
      ball.orbit = 0;
      this.completeOrbit();
    } else if (ball.orbit === 2 && ball.orbitDir < 0 && this.bx < 210 && this.vx < 0) {
      ball.orbit = 0;
      this.completeOrbit();
    }
  }

  private completeOrbit(): void {
    if (this.orbitCd > 0) return;
    this.orbitCd = 0.8;
    if (this.orbitMult < 5) this.orbitMult += 1;
    this.score += 800 * this.scoreMult();
    this.audio.orbit();
    this.fx.punch(8, 0.04);
    this.callout(`${this.orbitMult}X ORBIT!`, 1.5);
  }

  private startMultiball(): void {
    if (this.multiball) return;
    this.multiball = true;
    this.audio.multiball();
    this.fx.flash = 0.8;
    this.callout("MULTIBALL!!", 2);
    for (let i = 0; i < 2; i++) {
      this.balls.push({
        x: 300 + i * 140,
        y: 250,
        vx: i === 0 ? -180 : 180,
        vy: 120,
        spin: 0,
        trail: [],
        live: true,
        held: false,
        enteredPlay: true,
        orbit: 0,
        orbitDir: 0,
        fireT: 0,
        stuckT: 0,
        lastX: 300 + i * 140,
        lastY: 250,
      });
    }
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
    this.collideLocks();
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
      if (s.kind === "sling" && this.slingCd <= 0) {
        const dir = hit.x < 384 ? 1 : -1;
        this.vx += dir * 520;
        this.vy -= 220;
        this.score += 75 * this.scoreMult();
        if (dir > 0) this.slingFlashL = 0.16;
        else this.slingFlashR = 0.16;
        this.slingHits += 1;
        this.slingCd = 0.12;
        this.audio.kick();
        this.fx.burst(hit.x, hit.y, PAL.goldLite, 8, 200);
        this.fx.stars(hit.x, hit.y, 4);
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
    const molten = this.cfg.world === 2;
    if (molten) {
      const sp = Math.hypot(this.vx, this.vy) || 1;
      this.vx += (this.vx / sp) * 220;
      this.vy += (this.vy / sp) * 220;
      if (this.activeBall) this.activeBall.fireT = 1.1;
    }
    this.score += (molten ? 350 : 250) * this.scoreMult();
    this.charge = Math.min(1, this.charge + 0.18);
    this.audio.bumper();
    this.fx.burst(b.x, b.y, molten ? "#ff7a18" : PAL.mushroomLite, molten ? 16 : 10, molten ? 280 : 200);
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
    this.score += 400 * this.scoreMult();
    if (this.cfg.world === 2) this.anvilHits += 1;
    if (this.cfg.world === 3) this.kickbackT = 8;
    this.audio.hit();
    this.fx.burst(d.x + d.w / 2, d.y + d.h / 2, this.cfg.world === 3 ? PAL.cyanLite : this.cfg.world === 2 ? "#ff7a18" : PAL.goldLite, 10, 180);
    if (this.cfg.world === 3) this.audio.shatter();
    if (this.dropsDown >= 3) {
      this.rampLit = true;
      this.mult = Math.max(this.mult, 3);
      this.audio.skill();
      this.callout(this.cfg.world === 2 ? "FORGE ANVIL LIT — 3X" : this.cfg.world === 3 ? "ICE CRYSTALS SHATTERED — 3X" : "ROYAL SHIELDS DOWN — 3X", 1.8);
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
      this.score += 2000 * this.scoreMult();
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
    if (this.cfg.world === 3 && this.shieldHp > 0) {
      this.shieldHp -= 1;
      this.audio.hit();
      this.fx.float(cx, cy + 36, "BONE SHIELD");
      return;
    }
    const anvilBonus = this.cfg.world === 2 && this.anvilHits > 0 ? 2 : 0;
    if (anvilBonus) this.anvilHits -= 1;
    const dmg = 1 + (this.charge >= 1 ? 2 : 0) + anvilBonus;
    this.bossHp -= dmg;
    this.charge = 0;
    this.bossFlash = 0.2;
    this.score += 2500 * this.scoreMult();
    this.audio.shatter();
    this.fx.burst(cx, cy, PAL.cyan, 18, 260);
    this.fx.stars(cx, cy, 7);
    this.fx.punch(12, 0.06);
    this.fx.float(cx, cy + 36, this.charge >= 1 ? "SUPER HIT" : "SOUL HIT");
    if (this.bossHp <= 0) {
      this.bossDown = true;
      this.callout("ARCADE KO!", 2);
    }
  }

  frame(viewW: number, viewH: number): { x: number; y: number; w: number; h: number } {
    const { padTop, padBot, padSide } = pinballChrome(viewW, viewH);
    const availH = Math.max(80, viewH - padTop - padBot);
    const availW = Math.max(80, viewW - padSide * 2);
    const scale = Math.min(availW / TABLE_W, availH / TABLE_H);
    const portraitDeck = viewH >= viewW && viewW < 700;
    return {
      x: (viewW - TABLE_W * scale) / 2,
      y: portraitDeck ? padTop + 2 : padTop + Math.max(2, (availH - TABLE_H * scale) / 2),
      w: TABLE_W * scale,
      h: TABLE_H * scale,
    };
  }

  draw(ctx: CanvasRenderingContext2D, viewW: number, viewH: number): void {
    const { x: ox, y: oy, w } = this.frame(viewW, viewH);
    const scale = w / TABLE_W;

    const bg = this.cfg.world === 2 ? "bg_lava_forge.jpg" : this.cfg.world === 3 ? "bg_frozen_crypt.jpg" : "bg_castle_ramparts.jpg";
    drawRampartBackdrop(ctx, viewW, viewH, this.time * 12, true, bg);

    ctx.save();
    ctx.translate(ox + this.fx.shakeX, oy + this.fx.shakeY);
    ctx.scale(scale, scale);

    const fieldName = this.cfg.world === 2 ? "playfield_lava_forge.jpg" : this.cfg.world === 3 ? "playfield_frozen_crypt.jpg" : "playfield_courtyard.jpg";
    const field = image(fieldName);
    ctx.drawImage(field, 0, 0, TABLE_W, TABLE_H);
    ink(ctx, 6);
    ctx.strokeRect(2, 2, TABLE_W - 4, TABLE_H - 4);

    this.drawOrbit(ctx);
    this.drawSkillShot(ctx);

    if (this.cfg.boss) {
      const kingH = 276;
      const sprite = this.cfg.world === 2 ? "boss_magma_golem.png" : this.cfg.world === 3 ? "boss_skeleton_king.png" : "boss_goblin_king.png";
      ctx.save();
      ctx.fillStyle = this.cfg.world === 2 ? "rgba(18, 8, 4, 0.55)" : "rgba(8, 6, 12, 0.42)";
      ctx.beginPath();
      ctx.ellipse(384, 188, 176, 126, 0, 0, Math.PI * 2);
      ctx.fill();
      if (this.cfg.world === 2) {
        ctx.fillStyle = "rgba(255, 140, 40, 0.38)";
        ctx.beginPath();
        ctx.ellipse(384, 176, 168, 118, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      drawWorldBoss(ctx, sprite, 384, 304, kingH, -1, this.bossFlash);
      const pulse = 22 + Math.sin(this.time * 7) * 4;
      this.bossCrystal = this.weakPoint();
      if (this.cfg.world === 3 && this.shieldHp > 0) {
        this.drawBoneShield(ctx, this.bossCrystal.x - 70, this.bossCrystal.y + 10);
        this.drawBoneShield(ctx, this.bossCrystal.x + 70, this.bossCrystal.y + 10);
      }
      ctx.beginPath();
      ctx.arc(this.bossCrystal.x, this.bossCrystal.y, pulse, 0, Math.PI * 2);
      ctx.fillStyle = this.bossFlash > 0
        ? "rgba(200,251,255,0.85)"
        : this.cfg.world === 2
          ? "rgba(255, 140, 40, 0.42)"
          : this.cfg.world === 1
            ? "rgba(80, 230, 120, 0.38)"
            : "rgba(62,240,255,0.28)";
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

    this.drawSling(ctx, SLING_L, this.slingFlashL > 0);
    this.drawSling(ctx, SLING_R, this.slingFlashR > 0);
    for (const lock of this.locks) {
      ctx.beginPath();
      ctx.arc(lock.x, lock.y, 18, 0, Math.PI * 2);
      ctx.fillStyle = lock.lit ? PAL.goldLite : "rgba(18,12,8,0.88)";
      ctx.fill();
      ink(ctx, 3);
      ctx.stroke();
      ctx.fillStyle = "rgba(10, 8, 6, 0.72)";
      roundRect(ctx, lock.x - 92, lock.y - 10, 42, 20, 6);
      ctx.fill();
      comicText(ctx, "LOCK", lock.x - 50, lock.y, 11, lock.lit ? PAL.goldLite : PAL.white, "right");
    }
    if (this.cfg.world === 3 && this.kickbackT > 0) {
      ctx.fillStyle = "rgba(62,240,255,0.42)";
      ctx.fillRect(38, 668, 78, 56);
      ink(ctx, 3);
      ctx.strokeRect(38, 668, 78, 56);
      comicText(ctx, "KICKBACK", 77, 688, 11, PAL.cyanLite, "center");
      comicText(ctx, `${Math.ceil(this.kickbackT)}s`, 77, 708, 14, PAL.goldLite, "center");
    }

    for (const b of this.bumpers) {
      const pulse = 1 + b.flash * 1.8;
      drawSprite(ctx, "bumper_mushroom.png", b.x, b.y + b.r * 0.95, b.r * 2.45 * pulse, {
        anchor: "feet",
      });
      if (this.cfg.world === 2) {
        ctx.fillStyle = `rgba(255,122,24,${0.18 + b.flash * 0.45})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * (1.15 + b.flash), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const d of this.drops) {
      if (d.down) continue;
      this.drawDrop(ctx, d);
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

    for (const ball of this.balls) {
      if (!ball.live && !ball.held) continue;
      if (ball.live) drawCyanTrail(ctx, ball.trail);
      if (ball.fireT > 0) {
        ctx.fillStyle = `rgba(255,122,24,${0.25 + ball.fireT * 0.35})`;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_R * (1.4 + ball.fireT), 0, Math.PI * 2);
        ctx.fill();
      }
      drawSprite(ctx, "knight_ball.png", ball.x, ball.y, BALL_DIAMETER, {
        anchor: "center",
        rotation: ball.spin,
      });
    }

    this.fx.draw(ctx, 1 / Math.max(0.35, scale));
    ctx.restore();

    const { padBot } = pinballChrome(viewW, viewH);
    const frame = this.frame(viewW, viewH);
    if (padBot > 40) {
      ctx.fillStyle = "rgba(10, 8, 6, 0.92)";
      ctx.fillRect(0, viewH - padBot, viewW, padBot);
    }
    const banner = this.tilted ? "TILT!" : this.messageT > 0 ? this.message : "";
    const hud = hudBarHeight(viewH);
    const gap = frame.y - hud;
    const bannerY = gap >= 20 ? hud + gap * 0.52 : frame.y + frame.h * 0.62;
    if (banner) {
      const urgent = banner === "TILT!" || banner === "DANGER!" || banner === "WARNING!";
      const compact = viewW < 520 || viewH < 520;
      const size = urgent ? (compact ? 26 : 34) : 16;
      ctx.font = `900 ${size}px "Trebuchet MS", "Arial Black", Impact, sans-serif`;
      const textW = Math.min(viewW - 28, Math.max(120, ctx.measureText(banner).width + 28));
      roundRect(ctx, viewW / 2 - textW / 2, bannerY - (urgent ? 18 : 14), textW, urgent ? 36 : 28, 10);
      ctx.fillStyle = "rgba(10, 8, 6, 0.82)";
      ctx.fill();
      comicTextFit(ctx, banner, viewW / 2, bannerY, size, viewW - 40, urgent ? PAL.crimsonLite : PAL.cyanLite, "center");
    }
    if (this.cfg.boss) {
      comicText(ctx, `BOSS ${Math.max(0, this.bossHp)}`, viewW / 2, hud + 12, 13, PAL.cyanLite, "center");
    }
    const hintY = frame.y + frame.h + 14;
    if (padBot <= 40 && !this.live && !this.drained) {
      comicText(ctx, "HOLD LAUNCH  •  RELEASE TO SHOOT", viewW / 2, viewH - 16, 12, PAL.white, "center");
    } else if (this.skillWindow > 0 && !this.skillDone && !banner) {
      comicText(ctx, `SKILL SHOT  ${this.skillWindow.toFixed(1)}s`, viewW / 2, Math.min(viewH - padBot - 8, hintY), 12, PAL.goldLite, "center");
    }

    const tiltY = hud + 6;
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(12, tiltY, 72, 8);
    ctx.fillStyle = this.tilt > 0.66 ? PAL.crimson : this.tilt > 0.33 ? PAL.gold : PAL.cyan;
    ctx.fillRect(12, tiltY, 72 * this.tilt, 8);
  }

  private drawSkillShot(ctx: CanvasRenderingContext2D): void {
    if (this.skillWindow <= 0 || this.skillDone) return;
    const blink = 0.45 + Math.sin(this.time * 14) * 0.35;
    ctx.save();
    ctx.translate(this.skillTarget.x, this.skillTarget.y);
    ctx.rotate(this.time * 3.2);
    ctx.globalAlpha = blink;
    ctx.strokeStyle = PAL.goldLite;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 26 : 14;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    comicText(ctx, "SKILL SHOT", this.skillTarget.x, this.skillTarget.y + 38, 11, PAL.goldLite, "center");
  }

  private collideLocks(): void {
    for (const lock of this.locks) {
      if (lock.lit) continue;
      if (!this.collideCircle(lock.x, lock.y, 22, 0.7, false)) continue;
      lock.lit = true;
      this.score += 500 * this.scoreMult();
      this.audio.hit();
      this.fx.float(lock.x, lock.y - 18, "LOCK");
      if (this.locks.every((item) => item.lit)) this.startMultiball();
    }
  }

  private drawDrop(ctx: CanvasRenderingContext2D, d: Drop): void {
    if (this.cfg.world === 3) {
      ctx.beginPath();
      ctx.moveTo(d.x + d.w / 2, d.y);
      ctx.lineTo(d.x + d.w, d.y + d.h * 0.45);
      ctx.lineTo(d.x + d.w / 2, d.y + d.h);
      ctx.lineTo(d.x, d.y + d.h * 0.45);
      ctx.closePath();
      ctx.fillStyle = "rgba(180, 236, 255, 0.92)";
      ctx.fill();
      ink(ctx, 3);
      ctx.stroke();
      return;
    }
    if (this.cfg.world === 2) {
      roundRect(ctx, d.x - 6, d.y + 16, d.w + 12, 36, 5);
      ctx.fillStyle = "#9aa1ab";
      ctx.fill();
      ink(ctx, 3);
      ctx.stroke();
      ctx.fillStyle = "#ff8a22";
      ctx.fillRect(d.x, d.y + 28, d.w, 10);
      comicText(ctx, "ANVIL", d.x + d.w / 2, d.y + 8, 12, PAL.goldLite, "center");
      return;
    }
    roundRect(ctx, d.x, d.y, d.w, d.h, 6);
    ctx.fillStyle = PAL.gold;
    ctx.fill();
    ink(ctx, 3);
    ctx.stroke();
    ctx.fillStyle = PAL.crimson;
    ctx.beginPath();
    ctx.moveTo(d.x + d.w / 2, d.y + 8);
    ctx.lineTo(d.x + d.w - 5, d.y + 18);
    ctx.lineTo(d.x + d.w / 2, d.y + d.h - 8);
    ctx.lineTo(d.x + 5, d.y + 18);
    ctx.closePath();
    ctx.fill();
  }

  private guardStuck(ball: Ball, dt: number): void {
    const moved = Math.hypot(this.bx - ball.lastX, this.by - ball.lastY);
    const speed = Math.hypot(this.vx, this.vy);
    if (moved < 1.4 && speed < 90) ball.stuckT += dt;
    else ball.stuckT = 0;
    ball.lastX = this.bx;
    ball.lastY = this.by;
    if (ball.stuckT < 0.38) return;
    ball.stuckT = 0;
    const towardCenter = this.bx < 384 ? 1 : -1;
    this.vx += towardCenter * 160;
    this.vy -= 280;
    if (this.by > 900 && this.bx > 640) this.vy = -420;
    if (!this.enteredPlay && this.bx > 650) {
      this.vy = -520;
      this.vx = -40;
    }
    ball.vx = this.vx;
    ball.vy = this.vy;
  }

  private drawSling(ctx: CanvasRenderingContext2D, pts: [number, number][], flash: boolean): void {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fillStyle = flash ? "rgba(255, 214, 92, 0.96)" : "rgba(176, 36, 52, 0.92)";
    ctx.fill();
    ink(ctx, 3.4);
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = flash ? "rgba(255, 248, 196, 0.98)" : "rgba(255, 92, 108, 0.95)";
    ctx.lineWidth = flash ? 7 : 4.5;
    ctx.lineCap = "round";
    ctx.shadowColor = flash ? "rgba(255, 220, 90, 0.95)" : "rgba(255, 70, 90, 0.45)";
    ctx.shadowBlur = flash ? 16 : 6;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.stroke();
    ctx.restore();
    for (const post of [pts[0], pts[1], pts[2]]) {
      ctx.beginPath();
      ctx.arc(post[0], post[1], 5.5, 0, Math.PI * 2);
      ctx.fillStyle = PAL.silver;
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();
    }
  }

  private drawBoneShield(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(26, -18);
    ctx.lineTo(22, 22);
    ctx.lineTo(0, 36);
    ctx.lineTo(-22, 22);
    ctx.lineTo(-26, -18);
    ctx.closePath();
    ctx.fillStyle = "rgba(236, 228, 206, 0.94)";
    ctx.fill();
    ink(ctx, 3);
    ctx.stroke();
    ctx.strokeStyle = "rgba(120, 104, 78, 0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 24);
    ctx.moveTo(-14, -4);
    ctx.lineTo(14, -4);
    ctx.stroke();
    ctx.restore();
  }

  private drawOrbit(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.strokeStyle = "rgba(62,240,255,0.28)";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(384, 262, 148, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.strokeStyle = "rgba(62,240,255,0.7)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(384, 250, 168, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(384, 274, 128, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const t = (this.time * 0.7 + i / 5) % 1;
      const a = Math.PI * (1.08 + t * 0.84);
      const x = 384 + Math.cos(a) * 148;
      const y = 262 + Math.sin(a) * 148;
      ctx.fillStyle = PAL.cyanLite;
      ctx.beginPath();
      ctx.moveTo(x + 8, y);
      ctx.lineTo(x - 5, y - 6);
      ctx.lineTo(x - 5, y + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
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
  return spritePoint("boss_skeleton_king.png", x, feetY, h, facing, 157.8 / 361, 122.3 / 384);
}

function spritePoint(
  name: "boss_goblin_king.png" | "boss_magma_golem.png" | "boss_skeleton_king.png",
  x: number,
  feetY: number,
  h: number,
  facing: number,
  u: number,
  v: number,
): { x: number; y: number } {
  const img = image(name);
  const w = h * (img.naturalWidth / img.naturalHeight);
  const localX = (u - 0.5) * w;
  const localY = v * h;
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
