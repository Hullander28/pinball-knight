import { AudioBus, type MusicTrack } from "./audio";
import { adventureZoom, AdventureMode, BALL_H, KNIGHT_H, VIEW_H } from "./adventure";
import { ArcadeUi } from "./arcadeUi";
import { assetsReady, setKnightSource } from "./assets";
import { ControlsUi } from "./controlsUi";
import { PAL, comicText, comicTextFit, drawKnight, drawRampartBackdrop, drawSprite, slashPhase } from "./draw";
import { Input } from "./input";
import { BALL_DIAMETER, PinballMode, TABLE_W, hudBarHeight, safeInsets } from "./pinball";
import { cleanInitials, gradeRun, insertScore, loadScores, qualifies, type RankGrade } from "./scores";
import { currentSkin, knightImage, loadSkins, skinDef, unlockSkinForWorld } from "./skins";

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
  { id: "life", name: "EXTRA LIFE", cost: 10, desc: "Add one shared life" },
  { id: "sword", name: "SWORD DAMAGE", cost: 8, desc: "Combo hits bite harder" },
  { id: "roll", name: "BALL-UP BOOST", cost: 7, desc: "Ball-Up and pinball zip more" },
  { id: "mult", name: "PINBALL SCORE MULTIPLIER", cost: 9, desc: "Start the next tables at a higher multiplier" },
];

const WORLD_NAMES = ["", "SUNLIT CASTLE", "LAVA FORGE", "FROZEN CRYPT"] as const;
const PROGRESS_KEY = "pinball-knight-progress-v1";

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
  private world: 1 | 2 | 3 = 1;
  private unlocked: 1 | 2 | 3 = 1;
  private titleWorld: 1 | 2 | 3 = 1;
  private phase: "adventure" | "table" | "boss" = "adventure";
  private controls: ControlsUi;
  private arcade: ArcadeUi;
  private controlsFrom: Scene | null = null;
  private titleControls: HTMLButtonElement;
  private titleScores: HTMLButtonElement;
  private titleArmor: HTMLButtonElement;
  private hudGear: HTMLButtonElement;
  private secretsFound = 0;
  private bossesBeaten = 0;
  private runRank: RankGrade = "C";
  private scoreSaved = false;

  constructor(
    private canvas: HTMLCanvasElement,
    touchRoot: HTMLElement,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unsupported");
    this.ctx = ctx;
    const host = document.querySelector<HTMLElement>("#app") ?? document.body;
    loadSkins();
    setKnightSource(knightImage);
    this.controls = new ControlsUi(
      host,
      (settings) => this.input.setSettings(settings),
      (open) => this.onControlsOpen(open),
      () => ({ musicMuted: this.audio.musicMuted, sfxMuted: this.audio.sfxMuted }),
      (kind, muted) => {
        if (kind === "music") this.audio.setMusicMuted(muted);
        else this.audio.setSfxMuted(muted);
      },
    );
    this.arcade = new ArcadeUi(host);
    this.input = new Input(touchRoot, this.controls.current());
    this.titleControls = this.makeHudButton("title-controls", "CONTROLS");
    this.titleScores = this.makeHudButton("title-scores", "HIGH SCORES");
    this.titleArmor = this.makeHudButton("title-armor", "ARMOR");
    this.hudGear = this.makeHudButton("hud-gear", "⚙");
    this.titleControls.addEventListener("click", () => this.openControls());
    this.titleScores.addEventListener("click", () => this.arcade.showScores());
    this.titleArmor.addEventListener("click", () => this.arcade.showArmor(() => this.audio.ui()));
    this.hudGear.addEventListener("click", () => this.openControls());
    this.resize();
    window.addEventListener("resize", () => this.resize());
    const unlock = () => {
      this.audio.unlock();
      this.syncMusic();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    canvas.addEventListener("pointerdown", (e) => this.input.handleCanvasPointer(e, canvas, true));
    canvas.addEventListener("pointerup", (e) => this.input.handleCanvasPointer(e, canvas, false));
    canvas.addEventListener("pointercancel", (e) => this.input.handleCanvasPointer(e, canvas, false));
    canvas.addEventListener("lostpointercapture", (e) => this.input.handleCanvasPointer(e, canvas, false));

    const params = new URLSearchParams(location.search);
    this.demo = params.get("demo") ?? "";
    if (params.get("touch") === "1") this.input.usingTouch = true;
    if (this.demo) this.applyDemo(this.demo);

    this.unlocked = loadUnlocked();
    this.exposeMetrics();
    requestAnimationFrame((t) => this.frame(t));
  }

  private applyDemo(demo: string): void {
    this.coins = 12;
    this.lives = 3;
    if (demo === "stage1") this.startWorld(1);
    else if (demo === "world2") this.startWorld(2);
    else if (demo === "world3") this.startWorld(3);
    else if (demo === "multiball") {
      this.startPinball(false);
      this.pinball?.beginMultiball();
      this.pinball?.launchForTest();
    }
    else if (demo === "ballup") {
      this.startAdventure(1);
      if (this.adventure) {
        this.adventure.px = 1720;
        this.adventure.ball = true;
      }
    } else if (demo === "pinball") {
      this.startWorld(1);
      this.startPinball(false);
    }
    else if (demo === "shop") this.scene = "shop";
    else if (demo === "boss") {
      this.startWorld(1);
      if (this.adventure) this.adventure.px = this.adventure.stage.gateX - 280;
    } else if (demo === "bosspin") this.startPinball(true);
    else if (demo === "pinball2") {
      this.startWorld(2);
      this.startPinball(false);
    } else if (demo === "pinball3") {
      this.startWorld(3);
      this.startPinball(false);
    } else if (demo === "boss1") {
      this.startWorld(1);
      this.startPinball(true);
    } else if (demo === "boss2") {
      this.startWorld(2);
      this.startPinball(true);
    } else if (demo === "boss3") {
      this.startWorld(3);
      this.startPinball(true);
    }
    else if (demo === "gameover") {
      this.scene = "gameover";
      this.continueT = 10;
      this.score = 6400;
      this.runRank = this.computeRank(false);
    } else if (demo === "victory") {
      this.scene = "victory";
      this.world = 3;
      this.phase = "boss";
      this.score = 42000;
      this.coins = 18;
      this.bossesBeaten = 3;
      this.secretsFound = 3;
      this.lives = 3;
      this.victoryStats = { score: 42000, coins: 18 };
      this.beginEndRun("victory");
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
    this.audio.updateMusic();
    this.update(dt);
    this.syncMusic();
    this.draw();
    this.input.endFrame();
    requestAnimationFrame((nt) => this.frame(nt));
  }

  private update(dt: number): void {
    this.toastT = Math.max(0, this.toastT - dt);
    if (this.input.mutePressed) {
      this.audio.toggleSfx();
      this.audio.ui();
    }
    if (this.input.musicPressed) {
      this.audio.toggleMusic();
      this.audio.ui();
    }
    if (this.controls.isOpen() || this.arcade.isBlocking()) {
      this.input.blocked = true;
      this.syncChrome();
      return;
    }
    this.input.blocked = false;
    if (this.input.pausePressed && this.scene !== "title" && this.scene !== "gameover" && this.scene !== "victory") {
      if (this.scene === "pause") this.scene = this.prevScene;
      else {
        this.prevScene = this.scene;
        this.scene = "pause";
      }
      this.syncControls();
    }

    if (this.scene === "title") {
      this.input.setMode("menu", true);
      this.input.showTouch(this.input.usingTouch || matchMedia("(pointer: coarse)").matches);
      this.shopMoveLock = Math.max(0, this.shopMoveLock - dt);
      if (this.shopMoveLock <= 0 && this.input.left) {
        this.titleWorld = Math.max(1, this.titleWorld - 1) as 1 | 2 | 3;
        this.shopMoveLock = 0.2;
      }
      if (this.shopMoveLock <= 0 && this.input.right) {
        this.titleWorld = Math.min(this.unlocked, this.titleWorld + 1) as 1 | 2 | 3;
        this.shopMoveLock = 0.2;
      }
      if (this.input.confirmPressed || this.input.jumpPressed) this.newRun(this.titleWorld);
      return;
    }
    if (this.scene === "pause") {
      if (this.input.confirmPressed || this.input.jumpPressed) {
        this.scene = this.prevScene;
        this.syncControls();
      }
      return;
    }
    if (this.scene === "shop") {
      this.updateShop();
      return;
    }
    if (this.scene === "gameover") {
      if (!this.scoreSaved && this.continueT > 0) {
        this.continueT -= dt;
        if (this.input.coinPressed || this.input.confirmPressed) this.tryContinue();
        if (this.continueT <= 0) this.beginEndRun("gameover");
      } else if (this.input.confirmPressed || this.input.jumpPressed) {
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
      const scale = (this.h / VIEW_H) * adventureZoom(this.w, this.h);
      const viewW = this.w / scale;
      const viewH = this.h / scale;
      if (this.demo === "ballup") this.input.ball = true;
      const res = this.adventure.update(dt, this.input, viewW, viewH, this.w, this.h);
      this.coins += res.coins;
      this.score += res.score;
      this.secretsFound = Math.max(this.secretsFound, this.adventure.secretsFound);
      this.adventure.coinsGot = 0;
      this.adventure.scoreGot = 0;
      if (res.perk === "centerPost") this.centerPost = true;
      if (res.perk === "mult2") this.startMult = 2;
      if (res.died) this.loseLife(this.scene);
      if (res.done) this.startPinball(false);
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
        if (this.scene === "pinball1") this.startPinball(true);
        else {
          this.bossesBeaten = Math.max(this.bossesBeaten, this.world);
          this.awardSkin(this.world);
          if (this.world < 3) {
            this.unlockWorld((this.world + 1) as 1 | 2 | 3);
            this.scene = "shop";
            this.shopSel = 0;
            this.syncControls();
          } else {
            this.unlockWorld(3);
            this.victoryStats = { score: this.score, coins: this.coins };
            this.audio.victory();
            this.beginEndRun("victory");
          }
        }
      }
    }
  }

  private updateShop(): void {
    this.input.setMode("menu", false, true);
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
        if (item.id === "mult") this.startMult += 1;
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
      this.startWorld((Math.min(3, this.world + 1)) as 1 | 2 | 3);
    }
  }

  private newRun(world: 1 | 2 | 3 = 1): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.sword = 0;
    this.roll = 0;
    this.centerPost = false;
    this.startMult = 1;
    this.secretsFound = 0;
    this.bossesBeaten = 0;
    this.scoreSaved = false;
    this.audio.ui();
    this.startWorld(world);
  }

  private startWorld(world: 1 | 2 | 3): void {
    this.world = world;
    this.phase = "adventure";
    this.adventure = new AdventureMode(world, this.audio, { sword: this.sword, roll: this.roll });
    this.scene = "stage1";
    this.syncControls();
  }

  private startAdventure(id: 1 | 2 | 3): void {
    this.startWorld(id);
  }

  private startPinball(boss: boolean): void {
    this.pinballScoreBank = 0;
    this.phase = boss ? "boss" : "table";
    const table = this.world === 2 ? "LAVA FORGE TABLE" : this.world === 3 ? "FROZEN CRYPT TABLE" : "CASTLE COURTYARD TABLE";
    this.pinball = new PinballMode(this.audio, {
      title: boss ? `${WORLD_NAMES[this.world]} FINISHER` : table,
      target: boss ? 999999 : 8000,
      boss,
      world: this.world,
      centerPost: this.centerPost,
      startMult: this.startMult,
      ballSpeed: 1 + this.roll * 0.08,
    });
    this.scene = boss ? "bossPinball" : "pinball1";
    this.syncControls();
  }

  private unlockWorld(world: 1 | 2 | 3): void {
    if (world > this.unlocked) {
      this.unlocked = world;
      localStorage.setItem(PROGRESS_KEY, String(world));
    }
  }

  private loseLife(from: Scene): void {
    this.lives -= 1;
    this.audio.hurt();
    if (this.lives <= 0) {
      this.prevScene = from;
      this.scene = "gameover";
      this.continueT = 10;
      this.runRank = this.computeRank(false);
      this.audio.gameover();
      this.syncControls();
      return;
    }
    this.toast = `LIFE LOST  •  ${this.lives} LEFT`;
    this.toastT = 1.5;
    if ((from === "stage1" || from === "stage2") && this.adventure) {
      this.adventure.dead = false;
      this.adventure.hurtT = 1.4;
      this.adventure.hearts = this.adventure.maxHearts;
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
        this.adventure.hearts = this.adventure.maxHearts;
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
    this.input.pauseMenu = this.scene === "pause";
    if (this.scene === "stage1" || this.scene === "stage2") this.input.setMode("adventure");
    else if (this.scene === "pinball1" || this.scene === "bossPinball") this.input.setMode("pinball");
    else this.input.setMode("menu", this.scene === "title", this.scene === "shop");
    const playingHud =
      this.scene === "stage1" ||
      this.scene === "stage2" ||
      this.scene === "pinball1" ||
      this.scene === "bossPinball" ||
      this.scene === "pause";
    this.input.setHudButtons(playingHud);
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
    const blockedUi = this.controls.isOpen() || this.arcade.isBlocking();
    this.titleControls.hidden = this.scene !== "title" || blockedUi;
    this.titleScores.hidden = this.scene !== "title" || blockedUi;
    this.titleArmor.hidden = (this.scene !== "title" && this.scene !== "shop") || blockedUi;
    this.hudGear.hidden = !playing || blockedUi;
    const touch = this.input.usingTouch || matchMedia("(pointer: coarse)").matches;
    this.input.showTouch(touch && !blockedUi);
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
    if (this.toastT > 0) {
      const hud = hudBarHeight(this.h);
      comicTextFit(ctx, this.toast, this.w / 2, hud + 18, 15, this.w - 28, PAL.cyanLite, "center");
    }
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
    const short = this.h < 520;
    const inset = safeInsets();
    const barH = hudBarHeight(this.h);
    ctx.fillStyle = "rgba(10, 8, 6, 0.9)";
    ctx.fillRect(0, 0, this.w, barH);
    const hudLeft = 12 + inset.left;
    const progress = this.scene === "shop" ? "ARMORY" : this.phase === "boss" ? "BOSS" : this.phase === "table" ? "PINBALL" : "QUEST";
    const world = narrow ? `W${this.world}` : `W${this.world} ${WORLD_NAMES[this.world]}`;
    const pinballHud = this.scene === "pinball1" || this.scene === "bossPinball" || ((this.scene === "pause" || this.scene === "shop") && (this.prevScene === "pinball1" || this.prevScene === "bossPinball"));
    const score = pinballHud && this.pinball ? Math.floor(this.pinball.score) : this.score;
    const scoreLabel = pinballHud && this.pinball ? `${score}/${this.pinball.cfg.target}` : `${score}`;
    comicText(ctx, narrow ? `${world} ${scoreLabel}` : `${world}   ${scoreLabel}`, hudLeft, inset.top + (short ? 16 : 18), 12, PAL.goldLite, "left");
    const hp = this.adventure && (this.scene === "stage1" || this.scene === "stage2" || this.prevScene === "stage1" || this.prevScene === "stage2")
      ? `  HP${this.adventure.hearts}`
      : "";
    comicText(ctx, `${progress}  ♥${this.lives}  ${this.coins}c${hp}`, hudLeft, inset.top + (short ? 34 : 38), 12, PAL.white, "left");
  }

  private drawTitle(): void {
    const ctx = this.ctx;
    const titleBg = this.titleWorld === 2 ? "bg_lava_forge.jpg" : this.titleWorld === 3 ? "bg_frozen_crypt.jpg" : "bg_castle_ramparts.jpg";
    drawRampartBackdrop(ctx, this.w, this.h, this.time * 18, false, titleBg);
    ctx.fillStyle = "rgba(12, 8, 6, 0.28)";
    ctx.fillRect(0, 0, this.w, this.h);
    const portrait = this.h > this.w;
    const kh = Math.max(this.h * (portrait ? 0.12 : 0.16), 72);
    drawKnight(ctx, this.w * (portrait ? 0.28 : 0.27), this.h * (portrait ? 0.62 : 0.74), kh, 1, this.time, {
      ball: false,
      walk: this.time,
      slash: 0,
      bash: 0,
      hurt: false,
      air: false,
      vx: 0,
    });
    drawSprite(ctx, "knight_ball.png", this.w * (portrait ? 0.72 : 0.72), this.h * (portrait ? 0.58 : 0.68), kh * 0.55, {
      anchor: "center",
      rotation: this.time * 2.4,
    });
    const short = this.h < 520;
    const titleY = short ? 0.3 : 0.2;
    const maxText = this.w - 28;
    comicTextFit(ctx, "PINBALL KNIGHT", this.w / 2, this.h * titleY, Math.min(short ? 36 : 56, this.w * 0.08), maxText, PAL.goldLite, "center");
    comicTextFit(ctx, portrait ? "CASTLE  •  FORGE  •  CRYPT" : "SUNLIT CASTLE  •  LAVA FORGE  •  FROZEN CRYPT", this.w / 2, this.h * (short ? 0.42 : 0.3), portrait ? 14 : 16, maxText, PAL.white, "center");
    comicTextFit(ctx, portrait ? `WORLD ${this.titleWorld}  ${WORLD_NAMES[this.titleWorld]}` : `WORLD ${this.titleWorld}  ${WORLD_NAMES[this.titleWorld]}   LEFT/RIGHT TO CHOOSE`, this.w / 2, this.h * (short ? 0.52 : 0.38), portrait ? 14 : 16, maxText, PAL.goldLite, "center");
    comicTextFit(ctx, this.titleWorld > this.unlocked ? "LOCKED" : "PRESS START  /  TAP  /  ENTER", this.w / 2, this.h * (short ? 0.62 : 0.44), 18, maxText, PAL.cyanLite, "center");
    comicTextFit(ctx, `ARMOR  ${skinDef(currentSkin()).name}`, this.w / 2, this.h * (short ? 0.7 : 0.5), 14, maxText, PAL.goldLite, "center");
    const top = loadScores()[0];
    if (top) comicTextFit(ctx, `HIGH SCORE  ${top.initials}  ${top.score}  ${top.rank}`, this.w / 2, this.h * 0.55, 13, maxText, PAL.cyanLite, "center");
    if (!short) {
      const helpY = portrait ? 0.66 : 0.58;
      comicTextFit(ctx, portrait ? "Phone view is zoomed in for easier reading" : "Phone view is zoomed in so the knight and table stay easy to read", this.w / 2, this.h * helpY, 13, maxText, PAL.white, "center");
      comicTextFit(ctx, portrait ? "MOVE  JUMP  SWORD  BALL-UP" : "DESKTOP: WASD/ARROWS  SPACE JUMP  Z SLASH  X BALL", this.w / 2, this.h * (helpY + 0.04), 13, maxText, PAL.white, "center");
      comicTextFit(ctx, portrait ? "PINBALL: FLIPPERS  LAUNCH  NUDGE" : "PINBALL: A/D FLIPPERS  SPACE PLUNGER  W/N/SHIFT NUDGE", this.w / 2, this.h * (helpY + 0.08), 13, maxText, PAL.white, "center");
    }
  }

  private worldBackdrop(): "bg_castle_ramparts.jpg" | "bg_lava_forge.jpg" | "bg_frozen_crypt.jpg" {
    if (this.world === 2) return "bg_lava_forge.jpg";
    if (this.world === 3) return "bg_frozen_crypt.jpg";
    return "bg_castle_ramparts.jpg";
  }

  private drawShop(): void {
    const ctx = this.ctx;
    drawRampartBackdrop(ctx, this.w, this.h, this.time * 10, true, this.worldBackdrop());
    const short = this.h < 520;
    const shopTop = short ? 62 : this.w < 520 ? 78 : 88;
    const rowH = short ? 46 : 64;
    comicTextFit(ctx, "CASTLE ARMORY", this.w / 2, shopTop, short ? 22 : 32, this.w - 28, PAL.goldLite, "center");
    comicTextFit(ctx, `COINS ${this.coins}   LEFT/RIGHT CHOOSE   JUMP BUY   BALL CONTINUE`, this.w / 2, shopTop + 26, 12, this.w - 24, PAL.white, "center");
    SHOP.forEach((item, i) => {
      const y = shopTop + 58 + i * rowH;
      ctx.fillStyle = i === this.shopSel ? "rgba(240,192,64,0.28)" : "rgba(26,18,12,0.45)";
      ctx.fillRect(this.w * 0.08, y - 20, this.w * 0.84, short ? 40 : 54);
      comicTextFit(ctx, `${item.name}  —  ${item.cost}c`, this.w * 0.12, y, short ? 14 : 18, this.w * 0.76, i === this.shopSel ? PAL.goldLite : PAL.white, "left");
      if (!short) comicTextFit(ctx, item.desc, this.w * 0.12, y + 18, 13, this.w * 0.76, PAL.cyanLite, "left");
    });
    if (this.h >= 520) {
      comicTextFit(ctx, `ARMOR  ${skinDef(currentSkin()).name}`, this.w / 2, this.h - 188, 13, this.w - 28, PAL.goldLite, "center");
      comicTextFit(ctx, "BALL / X CONTINUES", this.w / 2, this.h - 166, 14, this.w - 28, PAL.cyanLite, "center");
    }
  }

  private drawGameOver(): void {
    const ctx = this.ctx;
    ctx.fillStyle = "#120c08";
    ctx.fillRect(0, 0, this.w, this.h);
    const short = this.h < 520;
    const hud = hudBarHeight(this.h);
    comicText(ctx, "GAME OVER", this.w / 2, short ? hud + 28 : this.h * 0.16, short ? 26 : 42, PAL.crimsonLite, "center");
    comicText(ctx, `RANK ${this.runRank}`, this.w / 2, short ? hud + 58 : this.h * 0.26, short ? 18 : 28, PAL.goldLite, "center");
    comicText(ctx, `SCORE ${this.score}`, this.w / 2, short ? hud + 82 : this.h * 0.34, 18, PAL.white, "center");
    if (this.continueT > 0 && !this.scoreSaved) {
      comicText(ctx, "CONTINUE?", this.w / 2, short ? hud + 100 : this.h * 0.42, short ? 16 : 24, PAL.goldLite, "center");
      comicText(ctx, String(Math.max(0, Math.ceil(this.continueT))), this.w / 2, short ? hud + 128 : this.h * 0.52, short ? 28 : 48, PAL.white, "center");
      comicTextFit(ctx, `INSERT COIN  (${this.continueCost} COINS)   YOU HAVE ${this.coins}`, this.w / 2, short ? hud + 156 : this.h * 0.62, short ? 12 : 15, this.w - 28, PAL.cyanLite, "center");
      comicText(ctx, "PRESS C / ENTER / START", this.w / 2, short ? hud + 176 : this.h * 0.68, 14, PAL.white, "center");
    } else {
      comicText(ctx, "PRESS START FOR TITLE", this.w / 2, this.h * 0.42, 14, PAL.white, "center");
    }
    if (!short) this.drawScoreBoard(this.h * 0.74);
    else if (this.h >= 430) this.drawScoreBoard(Math.min(this.h - 118, hud + 200));
  }

  private drawVictory(): void {
    const ctx = this.ctx;
    drawRampartBackdrop(ctx, this.w, this.h, this.time * 10, true, "bg_frozen_crypt.jpg");
    drawSprite(ctx, "boss_skeleton_king.png", this.w * 0.5, this.h * 0.92, this.h * 0.28, {
      anchor: "feet",
      alpha: 0.9,
    });
    const short = this.h < 520;
    const hud = hudBarHeight(this.h);
    comicText(ctx, "VICTORY", this.w / 2, short ? hud + 28 : this.h * 0.16, short ? 28 : 42, PAL.goldLite, "center");
    comicText(ctx, `RANK ${this.runRank}`, this.w / 2, short ? hud + 58 : this.h * 0.26, short ? 22 : 32, PAL.cyanLite, "center");
    comicTextFit(ctx, "THE ARMORED SKELETON KING FALLS", this.w / 2, short ? hud + 84 : this.h * 0.34, 16, this.w - 28, PAL.white, "center");
    comicTextFit(ctx, `SCORE ${this.victoryStats.score}   COINS ${this.victoryStats.coins}`, this.w / 2, short ? hud + 108 : this.h * 0.4, 16, this.w - 28, PAL.gold, "center");
    comicText(ctx, "PLAY AGAIN  —  ENTER / START", this.w / 2, short ? hud + 130 : this.h * 0.46, 14, PAL.white, "center");
    this.drawScoreBoard(short ? hud + 154 : this.h * 0.54);
  }

  private drawScoreBoard(top: number): void {
    const rows = loadScores().slice(0, 5);
    comicText(this.ctx, "HIGH SCORES", this.w / 2, top, 16, PAL.goldLite, "center");
    if (rows.length === 0) {
      comicText(this.ctx, "NO SCORES YET", this.w / 2, top + 24, 13, PAL.white, "center");
      return;
    }
    rows.forEach((row, i) => {
      comicText(this.ctx, `${i + 1}. ${row.initials}   ${row.score}   W${row.world}   ${row.rank}`, this.w / 2, top + 24 + i * 18, 13, PAL.white, "center");
    });
  }

  private computeRank(victory: boolean): RankGrade {
    return gradeRun({
      score: this.score,
      secrets: this.secretsFound,
      bosses: this.bossesBeaten,
      lives: this.lives,
      victory,
    });
  }

  private awardSkin(world: 1 | 2 | 3): void {
    const unlocked = unlockSkinForWorld(world);
    if (!unlocked) return;
    this.toast = `ARMOR UNLOCKED  ${skinDef(unlocked).name}`;
    this.toastT = 2.4;
    this.audio.skill();
  }

  private beginEndRun(kind: "victory" | "gameover"): void {
    this.runRank = this.computeRank(kind === "victory");
    this.continueT = 0;
    this.scene = kind;
    this.syncControls();
    if (!this.scoreSaved && qualifies(this.score)) {
      this.input.blocked = true;
      this.arcade.showInitials((initials) => {
        insertScore({
          initials: cleanInitials(initials),
          score: this.score,
          world: this.world,
          rank: this.runRank,
          date: new Date().toISOString(),
        });
        this.scoreSaved = true;
        this.input.blocked = false;
        this.syncControls();
      });
    } else {
      this.scoreSaved = true;
    }
  }

  private syncMusic(): void {
    let track: MusicTrack = "title";
    if (this.pinball?.multiball || this.scene === "bossPinball" || this.phase === "boss") track = "boss";
    else if (this.scene === "stage1" || this.scene === "stage2" || this.scene === "pinball1" || this.scene === "pause" || this.scene === "shop") {
      track = this.world === 2 ? "world2" : this.world === 3 ? "world3" : "world1";
    }
    if (this.scene === "title" || this.scene === "victory" || this.scene === "gameover") track = "title";
    this.audio.setTrack(track);
  }

  private exposeMetrics(): void {
    const api = {
      metrics: () => {
        const zoom = adventureZoom(this.w, this.h);
        const knightScreen = this.h * (KNIGHT_H / VIEW_H) * zoom;
        const ballScreen = this.h * (BALL_H / VIEW_H) * zoom;
        const slashProgress = this.adventure && this.adventure.slashT > 0 ? 1 - this.adventure.slashT / this.adventure.slashDur : 0;
        const pinballFrame = this.pinball ? this.pinball.frame(this.w, this.h) : null;
        return {
          scene: this.scene,
          world: this.world,
          phase: this.phase,
          unlocked: this.unlocked,
          balls: this.pinball?.ballCount() ?? 0,
          multiball: this.pinball?.multiball ?? false,
          slingHits: this.pinball?.slingHits ?? 0,
          orbitMult: this.pinball?.orbitMult ?? 1,
          knightFrame: this.adventure ? Math.floor(this.adventure.walk * 11) % 4 : 0,
          knightSprite: this.adventure
            ? this.adventure.ball
              ? "knight_ball.png"
              : this.adventure.slashT > 0
                ? (1 - this.adventure.slashT / this.adventure.slashDur) < 0.22
                  ? "knight_swing_1.png"
                  : (1 - this.adventure.slashT / this.adventure.slashDur) < 0.58
                    ? "knight_swing_2.png"
                    : "knight_swing_3.png"
                : Math.abs(this.adventure.vx) > 20 && this.adventure.onGround
                  ? `knight_run_${(Math.floor(this.adventure.walk * 11) % 4) + 1}.png`
                  : "knight_run.png"
            : null,
          viewW: this.w,
          viewH: this.h,
          adventureZoom: adventureZoom(this.w, this.h),
          knightHeightPx: knightScreen,
          knightPctOfView: knightScreen / this.h,
          ballUpHeightPx: ballScreen,
          ballUpPctOfStanding: BALL_H / KNIGHT_H,
          camX: this.adventure?.camX ?? 0,
          camY: this.adventure?.camY ?? 0,
          knightScreenY: this.adventure
            ? (this.adventure.py - this.adventure.camY) * ((this.h / VIEW_H) * adventureZoom(this.w, this.h))
            : 0,
          enemies: this.adventure
            ? this.adventure.stage.enemies.map((enemy) => ({
                kind: enemy.kind,
                x: enemy.x,
                y: enemy.y,
                facing: enemy.facing,
                alive: enemy.alive,
                flash: enemy.flash,
                stun: enemy.stun,
                turnCd: enemy.turnCd,
                telegraph: enemy.telegraph,
                attackAnim: enemy.attackAnim,
                moving: enemy.moving,
                cooldown: enemy.cooldown,
                sprite:
                  enemy.telegraph > 0 || enemy.attackAnim > 0
                    ? enemy.kind === "goblin"
                      ? "enemy_goblin_2.png"
                      : "enemy_skeleton_2.png"
                    : enemy.kind === "goblin"
                      ? "enemy_goblin_1.png"
                      : "enemy_skeleton_1.png",
              }))
            : [],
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
          assetCount: 30,
          lives: this.lives,
          coins: this.coins,
          score: this.score,
          hearts: this.adventure?.hearts ?? 0,
          secretsFound: this.secretsFound,
          bossesBeaten: this.bossesBeaten,
          rank: this.runRank,
          skin: currentSkin(),
          musicMuted: this.audio.musicMuted,
          sfxMuted: this.audio.sfxMuted,
          musicTrack: this.audio.currentTrack(),
          audioReady: this.audio.ready(),
          scores: loadScores(),
          tilted: this.pinball?.tilted ?? false,
          nudgeStrikes: this.pinball?.nudgeStrikes ?? 0,
          skillWindow: this.pinball?.skillWindow ?? 0,
          skillHit: this.pinball?.skillHit ?? false,
          locksLit: this.pinball?.locks.filter((lock) => lock.lit).length ?? 0,
          propsBroken: this.adventure?.stage.props.filter((prop) => prop.broken).length ?? 0,
          secretReady: this.adventure?.stage.secrets.some((secret) => secret.found) ?? false,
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
      multiball: () => this.pinball?.beginMultiball(),
      orbit: () => this.pinball?.forceOrbit(),
      orbitShot: () => this.pinball?.orbitShotForTest(),
      sling: () => this.pinball?.forceSling(),
      launch: () => this.pinball?.launchForTest(),
      nudge: () => this.pinball?.nudgeForTest(),
      skillShot: () => this.pinball?.skillShotForTest(),
      breakProp: () => this.adventure?.breakPropForTest(),
      enterSecret: () => this.adventure?.enterSecretForTest(),
      drainOne: () => this.pinball?.drainOneForTest(),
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

function loadUnlocked(): 1 | 2 | 3 {
  const raw = Number(localStorage.getItem(PROGRESS_KEY) || "1");
  if (raw >= 3) return 3;
  if (raw >= 2) return 2;
  return 1;
}
