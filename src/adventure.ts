import { AudioBus } from "./audio";
import {
  PAL,
  comicText,
  drawBumperMini,
  drawChest,
  drawCoin,
  drawCyanTrail,
  drawGate,
  drawGoblin,
  drawHeart,
  drawKnight,
  drawMeat,
  drawProp,
  drawRampartBackdrop,
  drawSecretHint,
  drawSkeleton,
  drawWorldBoss,
  drawStoneBlock,
  drawTunnelArch,
  drawWoodBlock,
} from "./draw";
import { Fx } from "./fx";
import { Input } from "./input";

export const KNIGHT_H = 72;
export const BALL_H = 36;
export const VIEW_H = KNIGHT_H / 0.115;
export const ADVENTURE_ZOOM = 1.5;
export const SLASH_DUR = 0.34;

export function adventureZoom(viewW: number, viewH: number): number {
  if (viewW < 520 && viewH >= viewW) return 2.2;
  if (viewH >= viewW) return 2.0;
  return 1.5;
}

export function adventureFootFrac(screenW: number, screenH: number, safeBottom = 0): number {
  const landscape = screenW > screenH && screenH < 520;
  const desktop = !landscape && screenW >= 900;
  const target = landscape || desktop ? 0.85 : 0.87;
  const buttonY = landscape || desktop ? 0.94 : 0.935;
  const buttonHalf = landscape ? 24 : desktop ? 34 : 32;
  const maxCenter = screenH - (safeBottom + buttonHalf + 6);
  const buttonTop = Math.min(screenH * buttonY, maxCenter) - buttonHalf;
  const feetY = Math.min(screenH * target, buttonTop - 10);
  return Math.max(0.72, Math.min(0.9, feetY / Math.max(1, screenH)));
}

function safeBottomInset(): number {
  if (typeof document === "undefined") return 0;
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sab")) || 0;
}

export interface AdventureResult {
  done: boolean;
  died: boolean;
  coins: number;
  score: number;
  perk?: "centerPost" | "mult2";
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Platform extends Rect {
  oneWay?: boolean;
}

interface Enemy {
  kind: "skeleton" | "goblin" | "guard";
  x: number;
  y: number;
  vx: number;
  hp: number;
  facing: number;
  alive: boolean;
  telegraph: number;
  cooldown: number;
  shielded: boolean;
  home: number;
  flash: number;
  stun: number;
  turnCd: number;
  kx: number;
  anim: number;
  patrol: number;
  attackAnim: number;
  moving: boolean;
}

interface Coin {
  x: number;
  y: number;
  taken: boolean;
}

interface Pickup {
  x: number;
  y: number;
  kind: "centerPost" | "mult2" | "chest";
  taken: boolean;
}

interface MiniBumper {
  x: number;
  y: number;
  r: number;
  flash: number;
}

interface Prop {
  kind: "crate" | "barrel" | "chest";
  x: number;
  y: number;
  hp: number;
  broken: boolean;
  loot: "coins" | "meat";
  flash: number;
}

interface Drop {
  kind: "coins" | "meat";
  x: number;
  y: number;
  taken: boolean;
}

interface Secret {
  x: number;
  y: number;
  w: number;
  h: number;
  hintX: number;
  found: boolean;
}

interface StageDef {
  name: string;
  width: number;
  ground: number;
  platforms: Platform[];
  tunnels: Rect[];
  coins: Coin[];
  pickups: Pickup[];
  enemies: Enemy[];
  bumpers: MiniBumper[];
  ramps: { x: number; y: number; w: number; h: number; dir: number }[];
  props: Prop[];
  drops: Drop[];
  secrets: Secret[];
  gateX: number;
  spawnX: number;
  boss: boolean;
}

export interface AdventureUpgrades {
  sword: number;
  roll: number;
}

function enemy(
  kind: Enemy["kind"],
  x: number,
  y: number,
  shielded = false,
): Enemy {
  return {
    kind,
    x,
    y,
    vx: kind === "goblin" ? 70 : 46,
    hp: kind === "guard" ? 3 : kind === "goblin" ? 2 : 2,
    facing: -1,
    alive: true,
    telegraph: 0,
    cooldown: 0.6,
    shielded,
    home: x,
    flash: 0,
    stun: 0,
    turnCd: 0,
    kx: 0,
    anim: x * 0.01,
    patrol: kind === "goblin" ? 110 : 86,
    attackAnim: 0,
    moving: false,
  };
}

function stage1(): StageDef {
  const g = 560;
  return {
    name: "SUNLIT CASTLE RAMPARTS",
    width: 4600,
    ground: g,
    spawnX: 80,
    gateX: 4440,
    boss: true,
    platforms: [
      { x: 0, y: g, w: 980, h: 80 },
      { x: 1080, y: g, w: 820, h: 80 },
      { x: 1900, y: g, w: 2700, h: 80 },
      { x: 420, y: g - 110, w: 140, h: 18, oneWay: true },
      { x: 640, y: g - 190, w: 120, h: 18, oneWay: true },
      { x: 1180, y: g - 120, w: 150, h: 18, oneWay: true },
      { x: 2140, y: g - 130, w: 160, h: 18, oneWay: true },
      { x: 2480, y: g - 200, w: 140, h: 18, oneWay: true },
      { x: 3180, y: g - 140, w: 180, h: 18, oneWay: true },
      { x: 3520, y: g - 210, w: 130, h: 18, oneWay: true },
      { x: 1680, y: g - 68, w: 220, h: 22 },
      { x: 3920, y: g - 68, w: 240, h: 22 },
    ],
    tunnels: [
      { x: 1680, y: g - 46, w: 220, h: 46 },
      { x: 3920, y: g - 46, w: 240, h: 46 },
    ],
    coins: [
      c(180, g - 40),
      c(240, g - 40),
      c(460, g - 150),
      c(680, g - 230),
      c(900, g - 40),
      c(1220, g - 160),
      c(1400, g - 40),
      c(1740, g - 28),
      c(1800, g - 28),
      c(1860, g - 28),
      c(2200, g - 170),
      c(2540, g - 240),
      c(2800, g - 40),
      c(3240, g - 180),
      c(3560, g - 250),
      c(3720, g - 40),
      c(4000, g - 28),
      c(4080, g - 28),
      c(4300, g - 40),
    ],
    pickups: [
      { x: 1840, y: g - 28, kind: "chest", taken: false },
      { x: 3560, y: g - 250, kind: "centerPost", taken: false },
    ],
    enemies: [
      enemy("skeleton", 520, g),
      enemy("goblin", 860, g),
      enemy("skeleton", 1320, g),
      enemy("guard", 2000, g, true),
      enemy("goblin", 2360, g),
      enemy("skeleton", 2900, g),
      enemy("guard", 3400, g, true),
      enemy("goblin", 3780, g),
      enemy("skeleton", 4240, g),
    ],
    bumpers: [
      { x: 2680, y: g - 28, r: 22, flash: 0 },
      { x: 2760, y: g - 70, r: 22, flash: 0 },
    ],
    ramps: [{ x: 2580, y: g - 18, w: 90, h: 18, dir: 1 }],
    props: [],
    drops: [],
    secrets: [],
  };
}

function stageLava(): StageDef {
  const g = 560;
  const foes = [
    enemy("goblin", 460, g),
    enemy("skeleton", 780, g),
    enemy("guard", 1180, g, true),
    enemy("goblin", 1560, g),
    enemy("guard", 1980, g, true),
    enemy("skeleton", 2460, g),
    enemy("goblin", 2920, g),
    enemy("guard", 3340, g, true),
    enemy("skeleton", 3720, g),
  ];
  for (const foe of foes) {
    foe.vx *= 1.25;
    foe.hp += 1;
  }
  return {
    name: "LAVA FORGE CAUSEWAY",
    width: 4200,
    ground: g,
    spawnX: 80,
    gateX: 3980,
    boss: true,
    platforms: [
      { x: 0, y: g, w: 900, h: 80 },
      { x: 1020, y: g, w: 780, h: 80 },
      { x: 1920, y: g, w: 2280, h: 80 },
      { x: 360, y: g - 120, w: 140, h: 18, oneWay: true },
      { x: 620, y: g - 200, w: 120, h: 18, oneWay: true },
      { x: 1140, y: g - 130, w: 150, h: 18, oneWay: true },
      { x: 1680, y: g - 68, w: 220, h: 22 },
      { x: 2140, y: g - 140, w: 160, h: 18, oneWay: true },
      { x: 2480, y: g - 210, w: 140, h: 18, oneWay: true },
      { x: 3000, y: g - 68, w: 240, h: 22 },
      { x: 3380, y: g - 150, w: 160, h: 18, oneWay: true },
    ],
    tunnels: [
      { x: 1680, y: g - 46, w: 220, h: 46 },
      { x: 3000, y: g - 46, w: 240, h: 46 },
    ],
    coins: [
      c(180, g - 40),
      c(400, g - 160),
      c(660, g - 240),
      c(1180, g - 170),
      c(1400, g - 40),
      c(1740, g - 28),
      c(1800, g - 28),
      c(2200, g - 180),
      c(2540, g - 250),
      c(2800, g - 40),
      c(3060, g - 28),
      c(3140, g - 28),
      c(3440, g - 190),
      c(3720, g - 40),
    ],
    pickups: [
      { x: 1860, y: g - 28, kind: "chest", taken: false },
      { x: 3440, y: g - 190, kind: "mult2", taken: false },
    ],
    enemies: foes,
    bumpers: [
      { x: 2680, y: g - 28, r: 22, flash: 0 },
      { x: 2760, y: g - 70, r: 22, flash: 0 },
    ],
    ramps: [{ x: 2580, y: g - 18, w: 90, h: 18, dir: 1 }],
    props: [],
    drops: [],
    secrets: [],
  };
}

function stageCrypt(): StageDef {
  const g = 560;
  return {
    name: "FROZEN CRYPT WALK",
    width: 4400,
    ground: g,
    spawnX: 80,
    gateX: 4160,
    boss: true,
    platforms: [
      { x: 0, y: g, w: 700, h: 80 },
      { x: 820, y: g, w: 640, h: 80 },
      { x: 1600, y: g, w: 2800, h: 80 },
      { x: 280, y: g - 120, w: 130, h: 18, oneWay: true },
      { x: 480, y: g - 200, w: 120, h: 18, oneWay: true },
      { x: 900, y: g - 140, w: 140, h: 18, oneWay: true },
      { x: 1120, y: g - 220, w: 120, h: 18, oneWay: true },
      { x: 1760, y: g - 68, w: 220, h: 22 },
      { x: 2100, y: g - 150, w: 150, h: 18, oneWay: true },
      { x: 2360, y: g - 230, w: 130, h: 18, oneWay: true },
      { x: 2680, y: g - 120, w: 160, h: 18, oneWay: true },
      { x: 3040, y: g - 200, w: 140, h: 18, oneWay: true },
      { x: 3380, y: g - 68, w: 240, h: 22 },
    ],
    tunnels: [
      { x: 1760, y: g - 46, w: 220, h: 46 },
      { x: 3380, y: g - 46, w: 240, h: 46 },
    ],
    coins: [
      c(180, g - 40),
      c(320, g - 160),
      c(520, g - 240),
      c(940, g - 180),
      c(1160, g - 260),
      c(1800, g - 28),
      c(2140, g - 190),
      c(2400, g - 270),
      c(2720, g - 160),
      c(3080, g - 240),
      c(3440, g - 28),
      c(3800, g - 40),
    ],
    pickups: [
      { x: 1860, y: g - 28, kind: "chest", taken: false },
      { x: 3080, y: g - 240, kind: "mult2", taken: false },
    ],
    enemies: [
      enemy("skeleton", 400, g),
      enemy("goblin", 760, g),
      enemy("guard", 1240, g, true),
      enemy("skeleton", 1680, g),
      enemy("goblin", 2140, g),
      enemy("guard", 2580, g, true),
      enemy("skeleton", 3120, g),
      enemy("goblin", 3600, g),
    ],
    bumpers: [{ x: 2500, y: g - 28, r: 22, flash: 0 }],
    ramps: [],
    props: [],
    drops: [],
    secrets: [],
  };
}

function worldBackdrop(world: WorldId): "bg_castle_ramparts.jpg" | "bg_lava_forge.jpg" | "bg_frozen_crypt.jpg" {
  if (world === 2) return "bg_lava_forge.jpg";
  if (world === 3) return "bg_frozen_crypt.jpg";
  return "bg_castle_ramparts.jpg";
}

function bossSprite(world: WorldId): "boss_goblin_king.png" | "boss_magma_golem.png" | "boss_skeleton_king.png" {
  if (world === 2) return "boss_magma_golem.png";
  if (world === 3) return "boss_skeleton_king.png";
  return "boss_goblin_king.png";
}

function bossTitle(world: WorldId): string {
  if (world === 2) return "THE MAGMA GOLEM";
  if (world === 3) return "THE SKELETON KING";
  return "THE GOBLIN KING";
}

function c(x: number, y: number): Coin {
  return { x, y, taken: false };
}

export type WorldId = 1 | 2 | 3;

export class AdventureMode {
  stage: StageDef;
  world: WorldId;
  px = 80;
  py = 560;
  vx = 0;
  vy = 0;
  facing = 1;
  onGround = false;
  coyote = 0;
  jumpBuf = 0;
  ball = false;
  slashT = 0;
  slashDur = SLASH_DUR;
  slashCombo = 1;
  slashAir = false;
  slashStruck = false;
  bashT = 0;
  combo = 0;
  comboWindow = 0;
  hurtT = 0;
  hearts = 3;
  maxHearts = 3;
  secretsFound = 0;
  walk = 0;
  spin = 0;
  trail: { x: number; y: number }[] = [];
  camX = 0;
  camY = 0;
  time = 0;
  coinsGot = 0;
  scoreGot = 0;
  perk?: "centerPost" | "mult2";
  gateOpen = false;
  finished = false;
  dead = false;
  bossHp = 18;
  bossMax = 18;
  bossX = 2920;
  bossY = 560;
  bossFacing = -1;
  bossTurnCd = 0;
  bossTele = 0;
  bossCd = 1.2;
  bossGuard = 6;
  bossCracked = false;
  bossAlive = true;
  message = "";
  messageT = 0;
  readonly fx = new Fx();

  constructor(
    public stageId: WorldId,
    private audio: AudioBus,
    private upgrades: AdventureUpgrades,
  ) {
    this.world = stageId;
    this.stage = stageId === 1 ? stage1() : stageId === 2 ? stageLava() : stageCrypt();
    decorateStage(this.stage, stageId);
    this.px = this.stage.spawnX;
    this.py = this.stage.ground;
    this.camX = Math.max(0, this.px - 180);
    this.camY = Math.max(0, this.py - (VIEW_H / ADVENTURE_ZOOM) * 0.87);
    this.hurtT = 1.2;
    this.gateOpen = false;
    this.bossX = this.stage.gateX - 180;
    this.bossY = this.stage.ground;
  }

  update(
    dt: number,
    input: Input,
    viewW: number,
    viewH = VIEW_H / ADVENTURE_ZOOM,
    screenW = viewW,
    screenH = viewH,
  ): AdventureResult {
    this.time += dt;
    if (this.fx.hitstop > 0) {
      this.fx.update(dt);
      return this.result();
    }
    this.fx.update(dt);
    for (const prop of this.stage.props) prop.flash = Math.max(0, prop.flash - dt);
    this.messageT = Math.max(0, this.messageT - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.slashT = Math.max(0, this.slashT - dt);
    this.bashT = Math.max(0, this.bashT - dt);
    this.comboWindow = Math.max(0, this.comboWindow - dt);
    if (this.comboWindow <= 0) this.combo = 0;

    const wantBall = input.ball;
    if (wantBall && !this.ball) {
      this.ball = true;
      this.audio.ball();
    } else if (!wantBall && this.ball && this.canStand()) {
      this.ball = false;
    }

    const speed = (this.ball ? 340 + this.upgrades.roll * 50 : 250) ;
    const accel = this.ball ? 1600 : 2200;
    let ax = 0;
    if (input.left) {
      ax -= accel;
      this.facing = -1;
    }
    if (input.right) {
      ax += accel;
      this.facing = 1;
    }
    this.vx += ax * dt;
    if (!input.left && !input.right) this.vx *= this.onGround ? 0.78 : 0.96;
    this.vx = Math.max(-speed, Math.min(speed, this.vx));

    if (input.jumpPressed) this.jumpBuf = 0.12;
    else this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (this.onGround) this.coyote = 0.1;
    else this.coyote = Math.max(0, this.coyote - dt);

    if (this.jumpBuf > 0 && this.coyote > 0 && !this.ball) {
      this.vy = -760;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.audio.jump();
    } else if (this.jumpBuf > 0 && this.coyote > 0 && this.ball) {
      this.vy = -420;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
    }

    const slashProgress = this.slashT > 0 ? 1 - this.slashT / this.slashDur : 1;
    const canChain = this.slashT <= 0 || slashProgress >= 0.62;
    if (input.slashPressed && canChain && !this.ball) {
      this.combo = this.comboWindow > 0 ? (this.combo % 3) + 1 : 1;
      this.comboWindow = 0.52;
      this.slashDur = SLASH_DUR;
      this.slashT = this.slashDur;
      this.slashCombo = this.combo;
      this.slashAir = !this.onGround;
      this.slashStruck = false;
      this.audio.slash();
    }
    if (this.slashT > 0 && !this.slashStruck && 1 - this.slashT / this.slashDur >= 0.24) {
      this.slashStruck = true;
      this.trySlash(false);
      this.smashProps(true);
    }
    if (input.bashPressed && this.bashT <= 0 && !this.ball) {
      this.bashT = 0.18;
      this.audio.bash();
      this.trySlash(true);
      this.smashProps(true);
    }

    this.vy += 2100 * dt;
    this.px += this.vx * dt;
    this.py += this.vy * dt;
    this.resolveWorld();

    if (Math.abs(this.vx) > 20 && this.onGround) this.walk += dt * (this.ball ? 2 : 1);
    if (this.ball) {
      this.spin += (this.vx * dt) / 16;
      this.trail.push({ x: this.px, y: this.py - 18 });
      if (this.trail.length > 10) this.trail.shift();
    } else {
      this.trail.length = 0;
    }
    this.smashProps(false);
    this.collect();
    this.checkSecrets();
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateBumpers(dt);

    if (this.py > this.stage.ground + 180) this.kill();

    const portrait = screenH > screenW * 0.92;
    const lookAhead = this.facing * Math.min(portrait ? 28 : 72, viewW * 0.1);
    const targetCamX = this.px + lookAhead - viewW * (portrait ? 0.5 : 0.42);
    const frameFrac = adventureFootFrac(screenW, screenH, safeBottomInset());
    const targetCamY = this.py - viewH * frameFrac;
    const follow = Math.min(1, dt * 10);
    this.camX += (targetCamX - this.camX) * follow;
    this.camY += (targetCamY - this.camY) * follow;
    const maxCamX = Math.max(0, this.stage.width - viewW);
    const worldH = Math.max(VIEW_H, this.stage.ground + viewH * (1 - frameFrac) + 80);
    const maxCamY = Math.max(0, worldH - viewH);
    this.camX = Math.max(0, Math.min(maxCamX, this.camX));
    this.camY = Math.max(0, Math.min(maxCamY, this.camY));
    const margin = Math.min(portrait ? 46 : 56, viewW * 0.34);
    this.camX = Math.max(this.px - (viewW - margin), Math.min(this.px - margin, this.camX));
    this.camX = Math.max(0, Math.min(maxCamX, this.camX));

    if (this.px > this.stage.gateX - 20 && this.gateOpen && !this.stage.boss) {
      this.finished = true;
    }
    if (this.stage.boss && this.px > this.stage.gateX - 280 && this.bossAlive) {
      this.gateOpen = false;
      if (this.px > this.stage.gateX - 360) this.message = `${bossTitle(this.world)} BLOCKS THE GATE`;
      this.messageT = 1.2;
      this.px = Math.min(this.px, this.stage.gateX - 40);
    }
    if (this.stage.boss && !this.bossAlive) {
      this.gateOpen = true;
      if (this.px > this.stage.gateX - 20) this.finished = true;
    }

    return this.result();
  }

  private result(): AdventureResult {
    return {
      done: this.finished,
      died: this.dead,
      coins: this.coinsGot,
      score: this.scoreGot,
      perk: this.perk,
    };
  }

  private body(): Rect {
    if (this.ball) return { x: this.px - 16, y: this.py - BALL_H, w: 32, h: BALL_H };
    return { x: this.px - 14, y: this.py - KNIGHT_H, w: 28, h: KNIGHT_H };
  }

  private canStand(): boolean {
    const stand = { x: this.px - 14, y: this.py - KNIGHT_H, w: 28, h: KNIGHT_H };
    for (const p of this.stage.platforms) {
      if (p.oneWay) continue;
      if (overlap(stand, p) && p.y + p.h > stand.y + 8 && p.y < this.py - BALL_H) return false;
    }
    for (const tunnel of this.stage.tunnels) {
      if (overlap(stand, tunnel)) return false;
    }
    return true;
  }

  private resolveWorld(): void {
    this.onGround = false;
    const halfW = this.ball ? 16 : 14;
    const height = this.ball ? BALL_H : KNIGHT_H;

    for (const p of this.stage.platforms) {
      if (p.oneWay) continue;
      const b = this.body();
      if (!overlap(b, p)) continue;
      const fromLeft = this.px < p.x + p.w / 2;
      const feetAbove = this.py <= p.y + 8;
      const headBelow = this.py - height >= p.y + p.h - 8;
      if (feetAbove && this.vy >= 0) {
        this.py = p.y;
        this.vy = 0;
        this.onGround = true;
        continue;
      }
      if (headBelow && this.vy < 0) {
        this.py = p.y + p.h + height;
        this.vy = 0;
        continue;
      }
      if (fromLeft) this.px = p.x - halfW;
      else this.px = p.x + p.w + halfW;
      this.vx = 0;
    }

    for (const p of this.stage.platforms) {
      if (!p.oneWay) continue;
      const b = this.body();
      if (!overlap(b, p)) continue;
      if (this.vy >= 0 && this.py - this.vy * 0.02 <= p.y + 12) {
        this.py = p.y;
        this.vy = 0;
        this.onGround = true;
      }
    }

    for (const r of this.stage.ramps) {
      if (this.px > r.x && this.px < r.x + r.w && this.py >= r.y - 4 && this.py <= r.y + r.h + 8) {
        const t = (this.px - r.x) / r.w;
        const top = r.y + r.h - t * r.h * r.dir;
        if (this.py >= top - 6) {
          this.py = top;
          this.vy = 0;
          this.onGround = true;
          if (this.ball) this.vx += 40 * r.dir;
        }
      }
    }
    this.px = Math.max(20, Math.min(this.stage.width - 20, this.px));
    this.unstick();
  }

  private unstick(): void {
    const body = this.body();
    for (const p of this.stage.platforms) {
      if (p.oneWay || !overlap(body, p)) continue;
      const pushLeft = body.x + body.w - p.x;
      const pushRight = p.x + p.w - body.x;
      const pushUp = body.y + body.h - p.y;
      const smallest = Math.min(pushLeft, pushRight, pushUp);
      if (smallest === pushUp && this.vy >= 0) {
        this.py = p.y;
        this.vy = 0;
        this.onGround = true;
      } else if (smallest === pushLeft) {
        this.px -= pushLeft + 0.5;
        this.vx = Math.min(0, this.vx);
      } else if (smallest === pushRight) {
        this.px += pushRight + 0.5;
        this.vx = Math.max(0, this.vx);
      }
    }
  }

  private collect(): void {
    for (const coin of this.stage.coins) {
      if (coin.taken) continue;
      if (Math.hypot(coin.x - this.px, coin.y - (this.py - (this.ball ? 18 : 36))) < 28) {
        coin.taken = true;
        this.coinsGot += 1;
        this.scoreGot += 100;
        this.audio.coin();
        this.fx.coins(coin.x, coin.y, 5);
        this.fx.float(coin.x, coin.y - 10, "+1");
      }
    }
    for (const p of this.stage.pickups) {
      if (p.taken) continue;
      if (Math.abs(p.x - this.px) < 28 && Math.abs(p.y - (this.py - 20)) < 36) {
        p.taken = true;
        if (p.kind === "chest") {
          this.coinsGot += 8;
          this.scoreGot += 800;
          this.audio.skill();
          this.fx.coins(p.x, p.y, 12);
          this.fx.float(p.x, p.y - 20, "SECRET CHEST +8");
          this.message = "SECRET CHEST! +8 COINS";
          this.messageT = 2;
        } else {
          this.perk = p.kind;
          this.audio.skill();
          this.fx.burst(p.x, p.y, PAL.cyan, 16, 220);
          this.fx.float(p.x, p.y - 16, p.kind === "centerPost" ? "CENTER POST" : "2X START");
          this.message = p.kind === "centerPost" ? "PINBALL PERK: CENTER POST SAVER" : "PINBALL PERK: 2X START MULTIPLIER";
          this.messageT = 2.2;
        }
      }
    }
    for (const drop of this.stage.drops) {
      if (drop.taken) continue;
      if (Math.hypot(drop.x - this.px, drop.y - (this.py - 20)) < 30) {
        drop.taken = true;
        if (drop.kind === "meat") this.healMeat(drop.x, drop.y);
        else {
          this.coinsGot += 2;
          this.scoreGot += 200;
          this.audio.coin();
          this.fx.coins(drop.x, drop.y, 6);
          this.fx.float(drop.x, drop.y - 12, "+2");
        }
      }
    }
  }

  private healMeat(x: number, y: number): void {
    if (this.hearts < this.maxHearts) {
      this.hearts += 1;
      this.audio.heal();
      this.fx.float(x, y - 16, "+1 HEART", PAL.crimsonLite);
      this.message = "ROAST MEAT! +1 HP";
    } else {
      this.scoreGot += 250;
      this.audio.heal();
      this.fx.float(x, y - 16, "FULL HP +250");
      this.message = "HEARTS FULL";
    }
    this.messageT = 1.4;
  }

  private smashProps(fromSlash: boolean): void {
    const reach = fromSlash ? 54 : 28;
    for (const prop of this.stage.props) {
      if (prop.broken) continue;
      const dx = Math.abs(prop.x - this.px);
      const dy = Math.abs(prop.y - this.py);
      const slashHit = fromSlash && dx < reach + 12 && dy < 50 && (prop.x - this.px) * this.facing > -14;
      const rollHit = !fromSlash && this.ball && dx < 32 && dy < 30 && Math.abs(this.vx) > 110;
      if (!slashHit && !rollHit) continue;
      prop.hp -= fromSlash ? 1 : 1;
      prop.flash = 0.16;
      this.audio.hit();
      if (prop.hp > 0) {
        this.fx.burst(prop.x, prop.y - 16, PAL.wood, 6, 140);
        continue;
      }
      prop.broken = true;
      this.scoreGot += 120;
      this.fx.burst(prop.x, prop.y - 16, PAL.wood, 14, 220);
      this.fx.burst(prop.x, prop.y - 16, PAL.goldLite, 8, 180);
      this.audio.shatter();
      this.stage.drops.push({ kind: prop.loot, x: prop.x, y: prop.y - 18, taken: false });
      this.fx.float(prop.x, prop.y - 36, prop.loot === "meat" ? "MEAT!" : "LOOT!");
    }
  }

  private checkSecrets(): void {
    for (const secret of this.stage.secrets) {
      if (secret.found) continue;
      if (!this.ball) continue;
      if (this.px > secret.x && this.px < secret.x + secret.w && this.py > secret.y && this.py <= secret.y + secret.h + 8) {
        secret.found = true;
        this.secretsFound += 1;
        this.scoreGot += 1000;
        this.audio.skill();
        this.fx.punch(10, 0.05);
        this.message = "SECRET FOUND! +1000";
        this.messageT = 2.2;
        this.fx.float(this.px, this.py - 50, "SECRET FOUND! +1000", PAL.goldLite);
      }
    }
  }

  breakPropForTest(index = 0): void {
    const prop = this.stage.props[index];
    if (!prop || prop.broken) return;
    this.px = prop.x;
    this.py = prop.y;
    this.ball = true;
    this.vx = 180;
    this.smashProps(false);
  }

  enterSecretForTest(): void {
    const secret = this.stage.secrets[0];
    if (!secret) return;
    this.ball = true;
    this.px = secret.x + secret.w * 0.5;
    this.py = this.stage.ground;
    this.checkSecrets();
  }

  private trySlash(bash: boolean): void {
    const reach = bash ? 46 : 52 + this.combo * 4;
    const dmg = bash ? 1 : 1 + this.upgrades.sword + (this.combo === 3 ? 1 : 0);
    const hx = this.px + this.facing * 28;
    const hy = this.py - 36;
    let hit = false;
    for (const e of this.stage.enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.x - hx) < reach + 4 && Math.abs(e.y - 28 - hy) < 44) {
        if (e.shielded && !bash && this.facing === e.facing * -1) {
          this.fx.float(e.x, e.y - 70, "BLOCKED");
          this.audio.hit();
          continue;
        }
        this.hurtEnemy(e, dmg, bash);
        hit = true;
      }
    }
    if (this.stage.boss && this.bossAlive) {
      if (Math.abs(this.bossX - hx) < reach + 20 && Math.abs(this.bossY - 50 - hy) < 70) {
        this.hitBoss(dmg, bash);
        hit = true;
      }
    }
    if (this.slashAir) {
      for (const e of this.stage.enemies) {
        if (!e.alive) continue;
        if (Math.abs(e.x - this.px) < 40 && this.py < e.y + 8 && this.py > e.y - 78) {
          this.hurtEnemy(e, dmg, false);
          this.vy = -520;
          hit = true;
        }
      }
    }
    if (hit) {
      this.fx.punch(9, 0.07);
      this.fx.stars(hx, hy, 6);
      this.fx.burst(hx, hy, PAL.cyanLite, 8, 180);
    } else if (!bash) {
      this.fx.burst(hx, hy, PAL.cyan, 4, 120);
    }
  }

  private overlapsEnemy(e: Enemy, halfW: number, halfH: number): boolean {
    const body = this.body();
    const box = { x: e.x - 16, y: e.y - 56, w: 32, h: 56 };
    const reach = { x: this.px - halfW, y: this.py - halfH, w: halfW * 2, h: halfH };
    return overlap(body, box) || overlap(reach, box);
  }

  private hurtEnemy(e: Enemy, dmg: number, bash: boolean): void {
    if (!e.alive || e.stun > 0.1) return;
    if (bash) e.shielded = false;
    e.hp -= dmg;
    e.flash = 0.14;
    e.stun = 0.22;
    e.telegraph = 0;
    e.attackAnim = 0;
    e.moving = false;
    const away = e.x >= this.px ? 1 : -1;
    e.kx = away * (bash ? 260 : 190);
    this.audio.hit();
    this.fx.burst(e.x, e.y - 30, PAL.cyan, 10, 200);
    this.scoreGot += 150;
    if (e.hp <= 0) {
      e.alive = false;
      e.flash = 0;
      e.stun = 0;
      e.kx = 0;
      this.scoreGot += 250;
      this.coinsGot += 1;
      this.fx.burst(e.x, e.y - 28, PAL.bone, 16, 240);
      this.fx.coins(e.x, e.y - 20, 4);
      this.fx.float(e.x, e.y - 60, "KO");
    }
  }

  private faceEnemy(e: Enemy, desired: number): void {
    if (desired === 0 || desired === e.facing || e.turnCd > 0) return;
    e.facing = desired;
    e.turnCd = 0.28;
  }

  private enemyPlatform(e: Enemy): Platform | null {
    let best: Platform | null = null;
    for (const p of this.stage.platforms) {
      if (p.oneWay) continue;
      if (e.x < p.x - 2 || e.x > p.x + p.w + 2) continue;
      if (Math.abs(e.y - p.y) > 14) continue;
      if (!best || p.w >= best.w) best = p;
    }
    return best;
  }

  private clampEnemy(e: Enemy): void {
    const plat = this.enemyPlatform(e);
    if (!plat) {
      let nearest: Platform | null = null;
      let best = Infinity;
      for (const p of this.stage.platforms) {
        if (p.oneWay) continue;
        const cx = Math.max(p.x + 16, Math.min(p.x + p.w - 16, e.x));
        const dist = Math.abs(cx - e.x) + Math.abs(p.y - e.y);
        if (dist < best) {
          best = dist;
          nearest = p;
        }
      }
      if (!nearest) {
        e.y = this.stage.ground;
        return;
      }
      e.x = Math.max(nearest.x + 16, Math.min(nearest.x + nearest.w - 16, e.x));
      e.y = nearest.y;
      e.kx = 0;
      return;
    }
    const pad = 16;
    const minX = plat.x + pad;
    const maxX = plat.x + plat.w - pad;
    if (e.x < minX) {
      e.x = minX;
      e.kx = Math.max(0, e.kx);
      if (e.facing < 0) {
        e.facing = 1;
        e.turnCd = 0.28;
      }
    } else if (e.x > maxX) {
      e.x = maxX;
      e.kx = Math.min(0, e.kx);
      if (e.facing > 0) {
        e.facing = -1;
        e.turnCd = 0.28;
      }
    }
    e.y = plat.y;
  }

  private updateEnemies(dt: number): void {
    for (const e of this.stage.enemies) {
      if (!e.alive) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.stun = Math.max(0, e.stun - dt);
      e.turnCd = Math.max(0, e.turnCd - dt);
      e.attackAnim = Math.max(0, e.attackAnim - dt);
      e.cooldown -= dt;
      e.anim += dt;
      e.moving = false;
      const dx = this.px - e.x;
      const chasing = Math.abs(dx) < 260;
      if (e.stun <= 0) {
        if (chasing) {
          if (dx > 18) this.faceEnemy(e, 1);
          else if (dx < -18) this.faceEnemy(e, -1);
        } else if (e.x >= e.home + e.patrol && e.facing > 0) {
          e.facing = -1;
          e.turnCd = 0.28;
        } else if (e.x <= e.home - e.patrol && e.facing < 0) {
          e.facing = 1;
          e.turnCd = 0.28;
        }
      }
      if (e.telegraph > 0) {
        e.telegraph -= dt;
        if (e.telegraph <= 0) {
          if (this.overlapsEnemy(e, 50, 44) && this.hurtT <= 0) {
            this.playerHit();
          }
          e.cooldown = 1.1;
          e.attackAnim = 0.24;
        }
      } else if (e.stun <= 0 && e.attackAnim <= 0 && Math.abs(dx) < 54 && e.cooldown <= 0) {
        e.telegraph = 0.38;
      } else if (e.stun <= 0 && e.attackAnim <= 0) {
        const holdMelee = chasing && Math.abs(dx) < 46;
        if (!holdMelee) {
          const speed = Math.abs(e.vx) || (e.kind === "goblin" ? 70 : 46);
          const step = e.facing * speed * dt * (chasing ? 1.15 : 0.6);
          let next = e.x + step;
          if (chasing) {
            if (e.facing > 0) next = Math.min(next, this.px - 46);
            else next = Math.max(next, this.px + 46);
          }
          e.moving = Math.abs(next - e.x) > 0.05;
          e.x = next;
        }
      }
      e.x += e.kx * dt;
      e.kx *= Math.max(0, 1 - dt * 8);
      if (Math.abs(e.kx) < 8) e.kx = 0;
      this.clampEnemy(e);
      if (this.ball && this.overlapsEnemy(e, 32, 30) && Math.abs(this.vx) > 120) {
        e.shielded = false;
        this.hurtEnemy(e, 2, true);
        this.vx *= 0.92;
        this.fx.punch(9, 0.05);
      } else if (!this.ball && this.overlapsEnemy(e, 28, 34) && this.hurtT <= 0 && e.telegraph <= 0 && e.stun <= 0) {
        this.playerHit();
      } else if (this.ball && this.overlapsEnemy(e, 32, 30) && this.hurtT <= 0) {
        e.shielded = false;
        this.hurtEnemy(e, 1, true);
      }
    }
  }

  private updateBoss(dt: number): void {
    if (!this.stage.boss || !this.bossAlive) return;
    this.bossCd -= dt;
    this.bossTurnCd = Math.max(0, this.bossTurnCd - dt);
    const dx = this.px - this.bossX;
    if (this.bossTurnCd <= 0 && Math.abs(dx) > 18) {
      const desired = dx > 0 ? 1 : -1;
      if (desired !== this.bossFacing) {
        this.bossFacing = desired;
        this.bossTurnCd = 0.28;
      }
    }
    if (this.bossTele > 0) {
      this.bossTele -= dt;
      if (this.bossTele <= 0) {
        if (Math.abs(this.px - this.bossX) < 90 && Math.abs(this.py - this.bossY) < 50 && this.hurtT <= 0) {
          this.playerHit();
        }
        this.bossCd = this.bossCracked ? 0.7 : 1.15;
        this.fx.punch(10, 0.04);
      }
    } else if (Math.abs(dx) < 110 && this.bossCd <= 0) {
      this.bossTele = 0.5;
    } else if (Math.abs(dx) >= 70) {
      this.bossX += this.bossFacing * (this.bossCracked ? 50 : 80) * dt;
      this.bossX = Math.max(this.stage.gateX - 360, Math.min(this.stage.gateX - 40, this.bossX));
    }
    if (this.ball && Math.abs(this.px - this.bossX) < 50 && Math.abs(this.py - this.bossY) < 40 && Math.abs(this.vx) > 140) {
      this.hitBoss(2, true);
      this.vx *= -0.4;
    }
  }

  private hitBoss(dmg: number, bash: boolean): void {
    if (!this.bossCracked && !bash && this.bossGuard > 0) {
      this.bossGuard -= 1;
      this.fx.float(this.bossX, this.bossY - 110, "GUARD");
      this.audio.hit();
      if (this.bossGuard <= 0) {
        this.bossCracked = true;
        this.audio.shatter();
        this.fx.burst(this.bossX, this.bossY - 50, PAL.cyan, 22, 260, "shard");
        this.message = "ARMOR CRACKED! KEEP SLASHING";
        this.messageT = 2;
      }
      return;
    }
    this.bossHp -= dmg + (this.bossCracked ? 1 : 0);
    this.audio.hit();
    this.fx.burst(this.bossX, this.bossY - 50, PAL.gold, 12, 220);
    this.fx.punch(8, 0.05);
    if (this.bossHp <= 0) {
      this.bossAlive = false;
      this.audio.shatter();
      this.fx.burst(this.bossX, this.bossY - 40, PAL.cyan, 30, 300);
        this.message = `${bossTitle(this.world)} STAGGERS — PINBALL FINISHER!`;
      this.messageT = 2;
      this.scoreGot += 3000;
    }
  }

  private updateBumpers(dt: number): void {
    for (const b of this.stage.bumpers) {
      b.flash = Math.max(0, b.flash - dt);
      const cy = this.py - (this.ball ? 18 : 28);
      const dx = this.px - b.x;
      const dy = cy - b.y;
      const d = Math.hypot(dx, dy);
      if (d < b.r + 16) {
        const nx = dx / (d || 1);
        const ny = dy / (d || 1);
        this.px += nx * 8;
        this.vx = nx * (this.ball ? 380 : 260);
        this.vy = ny * 260 - 180;
        b.flash = 0.15;
        this.audio.bumper();
        this.fx.burst(b.x, b.y, PAL.gold, 8, 180);
        this.fx.stars(b.x, b.y, 5);
        this.fx.coins(b.x, b.y, 3);
        this.scoreGot += 50;
      }
    }
  }

  private playerHit(): void {
    this.hurtT = 1.1;
    this.vx = -this.facing * 220;
    this.vy = -280;
    this.audio.hurt();
    this.fx.punch(12, 0.06);
    this.hearts -= 1;
    if (this.hearts <= 0) {
      this.hearts = 0;
      this.dead = true;
    } else {
      this.fx.float(this.px, this.py - 70, `HEART ${this.hearts}`, PAL.crimsonLite);
    }
  }

  private kill(): void {
    this.dead = true;
    this.audio.hurt();
  }

  draw(ctx: CanvasRenderingContext2D, viewW: number, viewH: number): void {
    const scale = (viewH / VIEW_H) * adventureZoom(viewW, viewH);
    ctx.save();
    ctx.translate(this.fx.shakeX, this.fx.shakeY);
    ctx.scale(scale, scale);
    const vw = viewW / scale;
    const vh = viewH / scale;

    drawRampartBackdrop(ctx, vw + 40, vh + 40, this.camX * 0.28, false, worldBackdrop(this.world));
    ctx.fillStyle = "rgba(18, 12, 8, 0.18)";
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.translate(-this.camX, -this.camY);

    for (const p of this.stage.platforms) {
      const y = p.y >= this.stage.ground ? p.y - 8 : p.y;
      const h = p.y >= this.stage.ground ? Math.max(96, this.camY + vh - p.y + 48, VIEW_H - p.y + 80) : Math.max(p.oneWay ? 16 : p.h, p.h);
      if (this.world === 1) {
        if (p.y >= this.stage.ground) drawStoneBlock(ctx, p.x, y, p.w, h);
        else if (p.oneWay) drawWoodBlock(ctx, p.x, y, p.w, h);
        else drawStoneBlock(ctx, p.x, y, p.w, h);
      } else {
        drawWorldBlock(ctx, this.world, p.x, y, p.w, h);
      }
    }

    for (const t of this.stage.tunnels) {
      drawTunnelArch(ctx, t.x, t.y, t.w, t.h);
      if (this.world !== 1) {
        drawWorldBlock(ctx, this.world, t.x - 6, t.y - 26, t.w + 12, 26);
        drawWorldBlock(ctx, this.world, t.x, t.y - 4, 16, t.h + 4);
        drawWorldBlock(ctx, this.world, t.x + t.w - 16, t.y - 4, 16, t.h + 4);
      }
    }

    for (const r of this.stage.ramps) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(r.x, r.y + r.h);
      ctx.lineTo(r.x + r.w, r.y);
      ctx.lineTo(r.x + r.w, r.y + r.h);
      ctx.closePath();
      ctx.clip();
      if (this.world === 1) drawWoodBlock(ctx, r.x, r.y, r.w, r.h);
      else drawWorldBlock(ctx, this.world, r.x, r.y, r.w, r.h);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(r.x, r.y + r.h);
      ctx.lineTo(r.x + r.w, r.y);
      ctx.lineTo(r.x + r.w, r.y + r.h);
      ctx.closePath();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    for (const b of this.stage.bumpers) drawBumperMini(ctx, b.x, b.y, b.r, b.flash);

    for (const secret of this.stage.secrets) {
      drawSecretHint(ctx, secret.hintX, this.stage.ground, this.world, this.time);
    }
    for (const prop of this.stage.props) {
      if (!prop.broken) drawProp(ctx, prop.kind, prop.x, prop.y, prop.flash);
    }
    for (const drop of this.stage.drops) {
      if (drop.taken) continue;
      if (drop.kind === "meat") drawMeat(ctx, drop.x, drop.y, this.time);
      else drawCoin(ctx, drop.x, drop.y, 10, this.time);
    }

    for (const coin of this.stage.coins) {
      if (!coin.taken) drawCoin(ctx, coin.x, coin.y, 10, this.time);
    }
    for (const p of this.stage.pickups) {
      if (p.taken) continue;
      if (p.kind === "chest") drawChest(ctx, p.x, p.y, false);
      else {
        drawCoin(ctx, p.x, p.y, 14, this.time);
      }
    }

    for (const e of this.stage.enemies) {
      if (!e.alive) continue;
      const eh = e.kind === "goblin" ? 62 : e.kind === "guard" ? 70 : 66;
      if (e.kind === "goblin") drawGoblin(ctx, e.x, e.y, eh, e.facing, e.anim, e.telegraph, e.flash, e.attackAnim, e.moving);
      else drawSkeleton(ctx, e.x, e.y, eh, e.facing, e.anim, e.shielded || e.kind === "guard", e.telegraph, e.flash, e.attackAnim, e.moving);
    }

    if (this.stage.boss && this.bossAlive) {
      drawWorldBoss(ctx, bossSprite(this.world), this.bossX, this.bossY, 148, this.bossFacing, this.bossCracked ? 0.08 : 0);
      ctx.fillStyle = "#1a120c";
      ctx.fillRect(this.bossX - 50, this.bossY - 140, 100, 10);
      ctx.fillStyle = PAL.crimson;
      ctx.fillRect(this.bossX - 50, this.bossY - 140, 100 * Math.max(0, this.bossHp / this.bossMax), 10);
    }

    drawGate(ctx, this.stage.gateX, this.stage.ground, 120, this.gateOpen, this.time);

    if (this.ball) drawCyanTrail(ctx, this.trail);

    drawKnight(ctx, this.px, this.py, this.ball ? BALL_H : KNIGHT_H, this.facing, this.time, {
      ball: this.ball,
      walk: this.walk,
      slash: this.slashT > 0 ? this.slashT / this.slashDur : 0,
      bash: this.bashT,
      hurt: this.hurtT > 0,
      air: !this.onGround,
      spin: this.spin,
      vx: this.vx,
      runFrame: this.walk * 11,
      slashPose:
        this.slashT > 0
          ? {
              progress: 1 - this.slashT / this.slashDur,
              combo: this.slashCombo,
              air: this.slashAir,
            }
          : null,
    });

    this.fx.draw(ctx, 1 / Math.max(0.4, scale));
    ctx.restore();

    if (this.fx.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.fx.flash * 0.35})`;
      ctx.fillRect(0, 0, vw, vh);
    }
    ctx.restore();

    const hud = viewH < 520 ? 46 : 54;
    for (let i = 0; i < this.maxHearts; i++) drawHeart(ctx, 18 + i * 22, hud + 18, i < this.hearts);
    if (viewW > 520) comicText(ctx, this.stage.name, viewW / 2, hud + 20, 16, PAL.goldLite, "center");
    if (this.messageT > 0) comicText(ctx, this.message, viewW / 2, hud + (viewW > 520 ? 44 : 42), viewW < 520 ? 14 : 18, PAL.cyanLite, "center");

    const titleBand = viewW > 520 ? hud + 38 : hud + 28;
    const controlBand = viewH - (viewH < 520 ? 92 : 168);
    for (const t of this.stage.tunnels) {
      const tunnelVisible =
        t.x + t.w > this.camX - 12 &&
        t.x < this.camX + vw + 12 &&
        t.y + t.h > this.camY - 24 &&
        t.y < this.camY + vh + 12;
      if (!tunnelVisible) continue;
      const tunnelLabel = this.world === 2 ? "HEAT TUNNEL" : "BALL-UP";
      const sx = (t.x + t.w / 2 - this.camX) * scale;
      const sy = (t.y - 18 - this.camY) * scale;
      if (sy > titleBand && sy < controlBand) {
        comicText(ctx, tunnelLabel, Math.max(48, Math.min(viewW - 48, sx)), sy, viewW < 520 ? 13 : 14, PAL.cyan, "center");
      }
    }
    for (const p of this.stage.pickups) {
      if (p.taken || p.kind === "chest") continue;
      const sx = (p.x - this.camX) * scale;
      const sy = (p.y - 28 - this.camY) * scale;
      if (sy > titleBand && sy < controlBand) comicText(ctx, "PERK", sx, sy, 12, PAL.cyan, "center");
    }
  }
}

function decorateStage(stage: StageDef, world: WorldId): void {
  const g = stage.ground;
  const secretX = world === 1 ? 250 : world === 2 ? 250 : 180;
  const secretW = 148;
  stage.platforms.push({ x: secretX, y: g - 68, w: secretW, h: 22 });
  stage.platforms.push({ x: secretX + secretW, y: g - 118, w: 24, h: 118 });
  stage.tunnels.push({ x: secretX, y: g - 46, w: secretW, h: 46 });
  stage.secrets.push({
    x: secretX + 16,
    y: g - 46,
    w: secretW - 8,
    h: 46,
    hintX: secretX - 22,
    found: false,
  });
  const meatX = secretX + 78;
  stage.drops.push({ kind: "meat", x: meatX, y: g - 22, taken: false });
  stage.coins.push(
    c(secretX + 36, g - 28),
    c(secretX + 58, g - 46),
    c(secretX + 80, g - 54),
    c(secretX + 102, g - 46),
    c(secretX + 124, g - 28),
  );
  const props: Prop[] =
    world === 1
      ? [
          prop("crate", 340, g, "coins"),
          prop("barrel", 700, g, "meat"),
          prop("chest", 1500, g, "coins"),
          prop("crate", 2300, g, "meat"),
          prop("barrel", 3100, g, "coins"),
          prop("chest", secretX + 110, g, "meat"),
        ]
      : world === 2
        ? [
            prop("barrel", 320, g, "coins"),
            prop("crate", 640, g, "meat"),
            prop("chest", 1480, g, "coins"),
            prop("barrel", 2260, g, "meat"),
            prop("crate", 2860, g, "coins"),
            prop("chest", secretX + 110, g, "meat"),
          ]
        : [
            prop("crate", 300, g, "meat"),
            prop("barrel", 620, g, "coins"),
            prop("chest", 1500, g, "meat"),
            prop("crate", 2320, g, "coins"),
            prop("barrel", 3000, g, "meat"),
            prop("chest", secretX + 110, g, "meat"),
          ];
  stage.props.push(...props);
}

function prop(kind: Prop["kind"], x: number, y: number, loot: Prop["loot"]): Prop {
  return { kind, x, y, hp: kind === "barrel" ? 2 : 1, broken: false, loot, flash: 0 };
}

function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function drawWorldBlock(
  ctx: CanvasRenderingContext2D,
  world: WorldId,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  drawStoneBlock(ctx, x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (world === 2) {
    ctx.fillStyle = "rgba(18, 10, 8, 0.78)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(255, 112, 32, 0.92)";
    ctx.fillRect(x, y, w, Math.min(7, Math.max(4, h * 0.22)));
    ctx.strokeStyle = "rgba(255, 138, 42, 0.95)";
    ctx.lineWidth = Math.max(2, Math.min(3.2, h * 0.12));
    ctx.beginPath();
    const seams = Math.max(1, Math.floor(w / 70));
    for (let i = 0; i < seams; i++) {
      const sx = x + 10 + i * 70;
      ctx.moveTo(sx, y + h * 0.28);
      ctx.lineTo(sx + 18, y + h * 0.62);
      ctx.lineTo(sx + 8, y + h * 0.9);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = "rgba(92, 156, 196, 0.5)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(236, 250, 255, 0.88)";
    ctx.fillRect(x, y, w, Math.min(8, Math.max(4, h * 0.24)));
    ctx.fillStyle = "rgba(186, 230, 255, 0.55)";
    ctx.fillRect(x, y + h - Math.min(5, h * 0.18), w, Math.min(5, h * 0.18));
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    const flecks = Math.max(2, Math.floor(w / 36));
    for (let i = 0; i < flecks; i++) {
      const fx = x + 8 + ((i * 37) % Math.max(10, w - 14));
      const fy = y + 5 + ((i * 17) % Math.max(6, h - 10));
      ctx.fillRect(fx, fy, 3, 2);
    }
  }
  ctx.restore();
  ctx.strokeStyle = world === 2 ? "#3a1c10" : "#d7f4ff";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2));
}

