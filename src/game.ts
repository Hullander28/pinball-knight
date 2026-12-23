import { AudioBus } from "./audio";
import { ADVENTURE_ZOOM, AdventureMode, BALL_H, KNIGHT_H, VIEW_H } from "./adventure";
import { assetsReady } from "./assets";
import { ControlsUi } from "./controlsUi";
import { PAL, comicText, drawKnight, drawRampartBackdrop, drawSprite, slashPhase } from "./draw";
import { Input } from "./input";
import { BALL_DIAMETER, PinballMode, TABLE_W } from "./pinball";

type Scene =
  | "title"
  | "stage1"
  | "pinball1"
  | "shop"
  | "stage2"
  | "bossPinball"
  | "victory"
  | "gameover"
  | "pause";

interface ShopItem {
  id: string;
  name: string;
  cost: number;
  desc: string;
}

const SHOP: ShopItem[] = [
  { id: "sword", name: "STRONGER SWORD", cost: 8, desc: "Combo hits bite harder" },
  { id: "roll", name: "FASTER BALL ROLL", cost: 7, desc: "Ball-Up and pinball zip more" },
  { id: "life", name: "EXTRA LIFE", cost: 10, desc: "Add one shared life" },
  { id: "post", name: "CENTER POST SAVER", cost: 9, desc: "Next table pops a drain saver" },
];

export class Game {
  private ctx: CanvasRenderingContext2D;
  private input: Input;
  private audio = new AudioBus();
  private scene: Scene = "title";
  private prevScene: Scene = "title";
  private adventure: AdventureMode | null = null;
  private pinball: PinballMode | null = null;
  private lives = 3;
  private coins = 0;
  private score = 0;
  private sword = 0;
  private roll = 0;
  private centerPost = false;
  private startMult = 1;
  private shopSel = 0;
  private continueT = 10;
  private continueCost = 6;
  private time = 0;
  private last = 0;
  private w = 800;
  private h = 450;
  private dpr = 1;
  private demo = "";
  private toast = "";
  private toastT = 0;
  private pinballScoreBank = 0;
  private victoryStats = { score: 0, coins: 0 };
  private shopMoveLock = 0;
  private controls: ControlsUi;
  private controlsFrom: Scene | null = null;
  private titleControls: HTMLButtonElement;
  private hudGear: HTMLButtonElement;

  constructor(
    private canvas: HTMLCanvasElement,
    touchRoot: HTMLElement,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unsupported");
    this.ctx = ctx;
    const host = document.querySelector<HTMLElement>("#app") ?? document.body;
    this.controls = new ControlsUi(
      host,
      (settings) => this.input.setSettings(settings),
      (open) => this.onControlsOpen(open),
    );
    this.input = new Input(touchRoot, this.controls.current());
    this.titleControls = this.makeHudButton("title-controls", "CONTROLS");
    this.hudGear = this.makeHudButton("hud-gear", "⚙");
    this.titleControls.addEventListener("click", () => this.openControls());
    this.hudGear.addEventListener("click", () => this.openControls());
    this.resize();
    window.addEventListener("resize", () => this.resize());
    const unlock = () => this.audio.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    canvas.addEventListener("pointerdown", (e) => this.input.handleCanvasPointer(e, canvas, true));
    canvas.addEventListener("pointerup", (e) => this.input.handleCanvasPointer(e, canvas, false));

    const params = new URLSearchParams(location.search);
    this.demo = params.get("demo") ?? "";
    if (params.get("touch") === "1") this.input.usingTouch = true;
    if (this.demo) this.applyDemo(this.demo);

    this.exposeMetrics();
    requestAnimationFrame((t) => this.frame(t));
  }

  private applyDemo(demo: string): void {
    this.coins = 12;
    this.lives = 3;
    if (demo === "stage1") this.startAdventure(1);
    else if (demo === "ballup") {
      this.startAdventure(1);
      if (this.adventure) {
        this.adventure.px = 1720;
        this.adventure.ball = true;
      }
    } else if (demo === "pinball") this.startPinball(false);
    else if (demo === "shop") this.scene = "shop";
    else if (demo === "boss") {
      this.startAdventure(2);
      if (this.adventure) this.adventure.px = 2700;
    } else if (demo === "bosspin") this.startPinball(true);
    else if (demo === "gameover") {
      this.scene = "gameover";
      this.continueT = 10;
    } else if (demo === "victory") {
      this.scene = "victory";
      this.score = 42000;
      this.coins = 18;
    }
    this.toastT = 0;
    this.syncControls();
  }

  private resize(): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private frame(t: number): void {
    const dt = Math.min(0.033, (t - this.last) / 1000 || 0.016);
    this.last = t;
    this.time += dt;
    this.input.beginFrame();
    this.update(dt);
    this.draw();
    this.input.endFrame();
    requestAnimationFrame((nt) => this.frame(nt));
  }

  private update(dt: number): void {
    this.toastT = Math.max(0, this.toastT - dt);
    if (this.input.mutePressed) {
      this.audio.toggleMute();
      this.audio.ui();
    }
    if (this.controls.isOpen()) {
      this.syncChrome();
      return;
    }
    if (this.input.pausePressed && this.scene !== "title" && this.scene !== "gameover" && this.scene !== "victory") {
      if (this.scene === "pause") this.scene = this.prevScene;
      else {
        this.prevScene = this.scene;
        this.scene = "pause";
      }
      this.syncControls();
    }

    if (this.scene === "title") {
      this.input.setMode("menu");
      this.input.showTouch(this.input.usingTouch || matchMedia("(pointer: coarse)").matches);
      if (this.input.confirmPressed || this.input.jumpPressed) this.newRun();
      return;
    }
    if (this.scene === "pause") return;
    if (this.scene === "shop") {
      this.updateShop();
      return;
    }
    if (this.scene === "gameover") {
      this.continueT -= dt;
      if (this.input.coinPressed || this.input.confirmPressed) this.tryContinue();
      if (this.continueT <= 0) {
        this.scene = "title";
        this.syncControls();
      }
      return;
    }
    if (this.scene === "victory") {
      if (this.input.confirmPressed || this.input.jumpPressed) {
        this.scene = "title";
        this.syncControls();
      }
      return;
    }

    if ((this.scene === "stage1" || this.scene === "stage2") && this.adventure) {
      const scale = (this.h / VIEW_H) * ADVENTURE_ZOOM;
      const viewW = this.w / scale;
      const viewH = this.h / scale;
      if (this.demo === "ballup") this.input.ball = true;
      const res = this.adventure.update(dt, this.input, viewW, viewH);
      this.coins += res.coins;
      this.score += res.score;
      this.adventure.coinsGot = 0;
      this.adventure.scoreGot = 0;
      if (res.perk === "centerPost") this.centerPost = true;
      if (res.perk === "mult2") this.startMult = 2;
      if (res.died) this.loseLife(this.scene);
      if (res.done) {
        if (this.scene === "stage1") this.startPinball(false);
        else this.startPinball(true);
      }
      return;
    }

    if ((this.scene === "pinball1" || this.scene === "bossPinball") && this.pinball) {
      const res = this.pinball.update(dt, this.input);
      const gained = res.score - this.pinballScoreBank;
      if (gained > 0) {
        this.score += gained;
        this.pinballScoreBank = res.score;
      }
      if (res.drained) {
        this.loseLife(this.scene);
        if (this.scene === "pinball1" || this.scene === "bossPinball") this.pinball.resetBall();
      }
      if (res.cleared) {
        if (this.scene === "pinball1") {
          this.scene = "shop";
          this.shopSel = 0;
          this.syncControls();
        } else {
          this.victoryStats = { score: this.score, coins: this.coins };
          this.scene = "victory";
          this.audio.victory();
          this.syncControls();
        }
      }
    }
  }

  private updateShop(): void {
    this.input.setMode("menu");
    this.shopMoveLock = Math.max(0, this.shopMoveLock - 0.016);
    if (this.shopMoveLock <= 0 && this.input.left) {
      this.shopSel = (this.shopSel + SHOP.length - 1) % SHOP.length;
      this.shopMoveLock = 0.18;
    }
    if (this.shopMoveLock <= 0 && this.input.right) {
      this.shopSel = (this.shopSel + 1) % SHOP.length;
      this.shopMoveLock = 0.18;
    }
    // edge-trigger-ish: use pressed confirms via slash/jump
    if (this.input.confirmPressed || this.input.jumpPressed || this.input.slashPressed) {
      const item = SHOP[this.shopSel];
      if (this.coins >= item.cost) {
        this.coins -= item.cost;
        if (item.id === "sword") this.sword += 1;
        if (item.id === "roll") this.roll += 1;
        if (item.id === "life") this.lives += 1;
        if (item.id === "post") this.centerPost = true;
        this.audio.coin();
        this.toast = `BOUGHT ${item.name}`;
        this.toastT = 1.4;
      } else {
        this.audio.hurt();
        this.toast = "NOT ENOUGH COINS";
        this.toastT = 1.2;
      }
    }
    if (this.input.ballPressed || this.input.pausePressed) {
      this.startAdventure(2);
    }
  }

  private newRun(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.sword = 0;
    this.roll = 0;
    this.centerPost = false;
    this.startMult = 1;
    this.audio.ui();
    this.startAdventure(1);
  }

  private startAdventure(id: 1 | 2): void {
    this.adventure = new AdventureMode(id, this.audio, { sword: this.sword, roll: this.roll });
    this.scene = id === 1 ? "stage1" : "stage2";
    this.syncControls();
  }

  private startPinball(boss: boolean): void {
    this.pinballScoreBank = 0;
    this.pinball = new PinballMode(this.audio, {
      title: boss ? "BOSS FINISHER TABLE" : "CASTLE COURTYARD TABLE",
      target: boss ? 999999 : 8000,
      boss,
      centerPost: this.centerPost,
      startMult: this.startMult,
      ballSpeed: 1 + this.roll * 0.08,
    });
    this.scene = boss ? "bossPinball" : "pinball1";
    this.syncControls();
  }

  private loseLife(from: Scene): void {
    this.lives -= 1;
    this.audio.hurt();
    if (this.lives <= 0) {
      this.prevScene = from;
      this.scene = "gameover";
      this.continueT = 10;
      this.audio.gameover();
      this.syncControls();
      return;
    }
    this.toast = `LIFE LOST  •  ${this.lives} LEFT`;
    this.toastT = 1.5;
    if ((from === "stage1" || from === "stage2") && this.adventure) {
      this.adventure.dead = false;
      this.adventure.hurtT = 1.4;
      this.adventure.px = Math.max(60, this.adventure.px - 40);
      this.adventure.py = this.adventure.stage.ground;
      this.adventure.vx = 0;
      this.adventure.vy = 0;
      this.adventure.ball = false;
    }
  }

  private tryContinue(): void {
    if (this.coins >= this.continueCost) {
      this.coins -= this.continueCost;
      this.lives = 3;
      this.scene = this.prevScene;
      this.audio.skill();
      if (this.adventure) {
        this.adventure.dead = false;
        this.adventure.hurtT = 1.5;
      }
      if (this.pinball) this.pinball.resetBall();
      this.syncControls();
    } else {
      this.toast = "NEED MORE COINS";
      this.toastT = 1.2;
      this.audio.hurt();
    }
  }

  private syncControls(): void {
    if (this.scene === "stage1" || this.scene === "stage2") this.input.setMode("adventure");
    else if (this.scene === "pinball1" || this.scene === "bossPinball") this.input.setMode("pinball");
    else this.input.setMode("menu");
    const touch = this.input.usingTouch || matchMedia("(pointer: coarse)").matches;
    this.input.showTouch(touch);
    this.syncChrome();
  }

  private makeHudButton(id: string, label: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.id = id;
    button.type = "button";
    button.textContent = label;
    document.querySelector("#app")?.appendChild(button);
    return button;
  }

  private syncChrome(): void {
    const playing = this.scene !== "title" && this.scene !== "gameover" && this.scene !== "victory";
    this.titleControls.hidden = this.scene !== "title" || this.controls.isOpen();
    this.hudGear.hidden = !playing || this.controls.isOpen();
  }

  private openControls(): void {
    if (this.controls.isOpen()) return;
    this.controlsFrom = this.scene;
    const pinballScene = this.scene === "pinball1" || this.scene === "bossPinball" || this.prevScene === "pinball1" || this.prevScene === "bossPinball";
    if (this.scene !== "title" && this.scene !== "pause" && this.scene !== "shop") {
      this.prevScene = this.scene;
      this.scene = "pause";
    }
    this.input.blocked = true;
    this.controls.show(pinballScene ? "pinball" : "adventure");
    this.syncControls();
  }

  private onControlsOpen(open: boolean): void {
    this.input.blocked = open;
    if (!open && this.controlsFrom && this.controlsFrom !== "pause" && this.controlsFrom !== "title" && this.controlsFrom !== "shop") {
      this.scene = this.controlsFrom;
    }
    this.controlsFrom = null;
    this.syncControls();
  }

  private draw(): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    if (this.scene === "title") this.drawTitle();
    else if (this.scene === "shop") this.drawShop();
    else if (this.scene === "gameover") this.drawGameOver();
    else if (this.scene === "victory") this.drawVictory();
    else if (this.scene === "pause") {
      this.drawPlay();
      ctx.fillStyle = "rgba(10,8,6,0.55)";
      ctx.fillRect(0, 0, this.w, this.h);
      comicText(ctx, "PAUSED", this.w / 2, this.h / 2, 42, PAL.goldLite, "center");
    } else this.drawPlay();

    if (this.scene !== "title") this.drawHud();
    if (this.toastT > 0) comicText(ctx, this.toast, this.w / 2, 72, 16, PAL.cyanLite, "center");
    this.syncChrome();
  }

  private drawPlay(): void {
    if ((this.scene === "stage1" || this.scene === "stage2" || (this.scene === "pause" && (this.prevScene === "stage1" || this.prevScene === "stage2"))) && this.adventure) {
      this.adventure.draw(this.ctx, this.w, this.h);
    } else if (this.pinball) {
      this.pinball.draw(this.ctx, this.w, this.h);
    }
  }

  private drawHud(): void {
    const ctx = this.ctx;
    const narrow = this.w < 520;
    const hudY = narrow ? 58 : 50;
    const hudLeft = 64;
    comicText(ctx, `LIVES ${this.lives}`, hudLeft, hudY, 13, PAL.white, "left");
    comicText(ctx, `COINS ${this.coins}`, narrow ? hudLeft : 168, narrow ? hudY + 18 : hudY, 13, PAL.goldLite, "left");
    const pinballHud = this.scene === "pinball1" || this.scene === "bossPinball" || this.prevScene === "pinball1" || this.prevScene === "bossPinball";
    if (!pinballHud) {
      comicText(ctx, `SCORE ${this.score}`, narrow ? this.w - 16 : Math.min(this.w * 0.55, this.w - 120), hudY, 13, PAL.white, narrow ? "right" : "center");
    }
    if (!narrow) comicText(ctx, this.audio.muted ? "MUTED" : "M MUTE", this.w - 130, 18, 12, PAL.white, "right");
  }

  private drawTitle(): void {
    const ctx = this.ctx;
    drawRampartBackdrop(ctx, this.w, this.h, this.time * 18, false);
    ctx.fillStyle = "rgba(12, 8, 6, 0.28)";
    ctx.fillRect(0, 0, this.w, this.h);
    const kh = Math.max(this.h * 0.16, 78);
    drawKnight(ctx, this.w * 0.27, this.h * 0.74, kh, 1, this.time, {
      ball: false,
      walk: this.time,
      slash: 0.4,
      bash: 0,
      hurt: false,
      air: false,
    });
    drawSprite(ctx, "knight_ball.png", this.w * 0.72, this.h * 0.68, kh * 0.55, {
      anchor: "center",
      rotation: this.time * 2.4,
    });
    comicText(ctx, "PINBALL KNIGHT", this.w / 2, this.h * 0.2, Math.min(56, this.w * 0.08), PAL.goldLite, "center");
    comicText(ctx, "RAMPARTS  •  BALL-UP  •  COURTYARD PINBALL", this.w / 2, this.h * 0.3, 16, PAL.white, "center");
    comicText(ctx, "PRESS START  /  TAP  /  ENTER", this.w / 2, this.h * 0.4, 18, PAL.cyanLite, "center");
    comicText(ctx, "Adventure camera is zoomed in 30% so the comic art reads on a phone", this.w / 2, this.h * 0.8, 13, PAL.ink, "center");
    comicText(ctx, "DESKTOP: WASD/ARROWS  SPACE JUMP  Z SLASH  X BALL", this.w / 2, this.h * 0.87, 13, PAL.ink, "center");
    comicText(ctx, "PINBALL: A/D FLIPPERS  SPACE PLUNGER  W NUDGE", this.w / 2, this.h * 0.92, 13, PAL.ink, "center");
  }

  private drawShop(): void {
    const ctx = this.ctx;
    drawRampartBackdrop(ctx, this.w, this.h, this.time * 10, true);
    comicText(ctx, "CASTLE ARMORY", this.w / 2, 48, 32, PAL.goldLite, "center");
    comicText(ctx, `COINS ${this.coins}   LEFT/RIGHT CHOOSE   JUMP/SLASH BUY   BALL CONTINUE`, this.w / 2, 86, 13, PAL.white, "center");
    SHOP.forEach((item, i) => {
      const y = 130 + i * 70;
      ctx.fillStyle = i === this.shopSel ? "rgba(240,192,64,0.28)" : "rgba(26,18,12,0.45)";
      ctx.fillRect(this.w * 0.12, y - 24, this.w * 0.76, 58);
      comicText(ctx, `${item.name}  —  ${item.cost}c`, this.w * 0.16, y, 18, i === this.shopSel ? PAL.goldLite : PAL.white, "left");
      comicText(ctx, item.desc, this.w * 0.16, y + 20, 13, PAL.cyanLite, "left");
    });
    comicText(ctx, "PRESS BALL / X TO ENTER THE KEEP", this.w / 2, this.h - 48, 16, PAL.cyanLite, "center");
  }

  private drawGameOver(): void {
    const ctx = this.ctx;
    ctx.fillStyle = "#120c08";
    ctx.fillRect(0, 0, this.w, this.h);
    comicText(ctx, "GAME OVER", this.w / 2, this.h * 0.28, 48, PAL.crimsonLite, "center");
    comicText(ctx, "CONTINUE?", this.w / 2, this.h * 0.4, 28, PAL.goldLite, "center");
    comicText(ctx, String(Math.max(0, Math.ceil(this.continueT))), this.w / 2, this.h * 0.52, 56, PAL.white, "center");
    comicText(ctx, `INSERT COIN  (${this.continueCost} COINS)   YOU HAVE ${this.coins}`, this.w / 2, this.h * 0.64, 16, PAL.cyanLite, "center");
    comicText(ctx, "PRESS C / ENTER / START", this.w / 2, this.h * 0.72, 14, PAL.white, "center");
  }

  private drawVictory(): void {
    const ctx = this.ctx;
    drawRampartBackdrop(ctx, this.w, this.h, this.time * 10, true);
    drawSprite(ctx, "boss_skeleton_king.png", this.w * 0.5, this.h * 0.92, this.h * 0.28, {
      anchor: "feet",
      alpha: 0.9,
    });
    comicText(ctx, "ARCADE KO!", this.w / 2, this.h * 0.28, 48, PAL.goldLite, "center");
    comicText(ctx, "THE SKELETON KING FALLS", this.w / 2, this.h * 0.4, 20, PAL.white, "center");
    comicText(ctx, `SCORE ${this.victoryStats.score}`, this.w / 2, this.h * 0.52, 24, PAL.cyanLite, "center");
    comicText(ctx, `COINS ${this.victoryStats.coins}`, this.w / 2, this.h * 0.6, 20, PAL.gold, "center");
    comicText(ctx, "PLAY AGAIN  —  ENTER / START", this.w / 2, this.h * 0.74, 16, PAL.white, "center");
  }

  private exposeMetrics(): void {
    const api = {
      metrics: () => {
        const knightScreen = this.h * (KNIGHT_H / VIEW_H) * ADVENTURE_ZOOM;
        const ballScreen = this.h * (BALL_H / VIEW_H) * ADVENTURE_ZOOM;
        const slashProgress = this.adventure && this.adventure.slashT > 0 ? 1 - this.adventure.slashT / this.adventure.slashDur : 0;
        const pinballFrame = this.pinball ? this.pinball.frame(this.w, this.h) : null;
        return {
          scene: this.scene,
          viewW: this.w,
          viewH: this.h,
          adventureZoom: ADVENTURE_ZOOM,
          knightHeightPx: knightScreen,
          knightPctOfView: knightScreen / this.h,
          ballUpHeightPx: ballScreen,
          ballUpPctOfStanding: BALL_H / KNIGHT_H,
          camX: this.adventure?.camX ?? 0,
          camY: this.adventure?.camY ?? 0,
          slash: this.adventure
            ? {
                active: this.adventure.slashT > 0,
                progress: slashProgress,
                phase: this.adventure.slashT > 0 ? slashPhase(slashProgress) : "idle",
                combo: this.adventure.slashCombo,
                air: this.adventure.slashAir,
                hitstop: this.adventure.fx.hitstop,
              }
            : null,
          controlsOpen: this.controls.isOpen(),
          touchSize: this.controls.current().touchSize,
          pinballFrame,
          pinballBallDiameterTable: BALL_DIAMETER,
          pinballBallPctOfPlayfield: BALL_DIAMETER / TABLE_W,
          assetsReady: assetsReady(),
          lives: this.lives,
          coins: this.coins,
          score: this.score,
          adventureBall: this.adventure?.ball ?? false,
          adventureX: this.adventure?.px ?? 0,
          pinball: this.pinball
            ? {
                x: this.pinball.bx,
                y: this.pinball.by,
                vx: this.pinball.vx,
                vy: this.pinball.vy,
                live: this.pinball.live,
                score: this.pinball.score,
              }
            : null,
        };
      },
      setScene: (demo: string) => this.applyDemo(demo),
      warp: (x: number, ball = false) => {
        if (!this.adventure) return;
        this.adventure.px = x;
        this.adventure.py = this.adventure.stage.ground;
        this.adventure.ball = ball;
        this.adventure.vx = 0;
        this.adventure.vy = 0;
      },
    };
    (window as unknown as { __pinballKnight: typeof api }).__pinballKnight = api;
  }
}
