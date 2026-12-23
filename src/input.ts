import type { ControlSettings, KeyAction } from "./controls";

export type ControlMode = "adventure" | "pinball" | "menu";

export class Input {
  left = false;
  right = false;
  up = false;
  down = false;
  jump = false;
  slash = false;
  bash = false;
  ball = false;
  flipL = false;
  flipR = false;
  plunger = false;
  nudge = false;
  confirm = false;
  pause = false;
  mute = false;
  music = false;
  coin = false;

  jumpPressed = false;
  slashPressed = false;
  bashPressed = false;
  ballPressed = false;
  confirmPressed = false;
  pausePressed = false;
  mutePressed = false;
  musicPressed = false;
  nudgePressed = false;
  plungerPressed = false;
  plungerReleased = false;
  coinPressed = false;

  usingTouch = false;
  mode: ControlMode = "menu";
  worldSelect = true;
  blocked = false;

  private keys = new Set<string>();
  private latched = {
    jump: false,
    slash: false,
    bash: false,
    ball: false,
    confirm: false,
    pause: false,
    mute: false,
    music: false,
    nudge: false,
    plunger: false,
    coin: false,
  };
  private prev = {
    jump: false,
    slash: false,
    bash: false,
    ball: false,
    confirm: false,
    pause: false,
    mute: false,
    music: false,
    nudge: false,
    plunger: false,
    coin: false,
  };
  private touchRoot: HTMLElement;
  private pointers = new Map<number, { x: number; y: number }>();
  private settings: ControlSettings;

  constructor(touchRoot: HTMLElement, settings: ControlSettings) {
    this.touchRoot = touchRoot;
    this.settings = settings;
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.clearAll);
    this.touchRoot.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
    window.addEventListener(
      "touchstart",
      () => {
        this.usingTouch = true;
      },
      { passive: true },
    );
  }

  setSettings(settings: ControlSettings): void {
    this.settings = settings;
    this.renderTouch();
  }

  setMode(mode: ControlMode, worldSelect = mode === "menu"): void {
    this.mode = mode;
    this.worldSelect = worldSelect;
    this.renderTouch();
  }

  showTouch(show: boolean): void {
    this.touchRoot.hidden = !show;
    if (show) this.renderTouch();
  }

  beginFrame(): void {
    if (this.blocked) {
      this.jumpPressed = false;
      this.slashPressed = false;
      this.bashPressed = false;
      this.ballPressed = false;
      this.confirmPressed = false;
      this.pausePressed = false;
      this.mutePressed = false;
      this.musicPressed = false;
      this.nudgePressed = false;
      this.coinPressed = false;
      this.plungerPressed = false;
      this.plungerReleased = false;
      return;
    }
    this.jumpPressed = this.latched.jump || (this.jump && !this.prev.jump);
    this.slashPressed = this.latched.slash || (this.slash && !this.prev.slash);
    this.bashPressed = this.latched.bash || (this.bash && !this.prev.bash);
    this.ballPressed = this.latched.ball || (this.ball && !this.prev.ball);
    this.confirmPressed = this.latched.confirm || (this.confirm && !this.prev.confirm);
    this.pausePressed = this.latched.pause || (this.pause && !this.prev.pause);
    this.mutePressed = this.latched.mute || (this.mute && !this.prev.mute);
    this.musicPressed = this.latched.music || (this.music && !this.prev.music);
    this.nudgePressed = this.latched.nudge || (this.nudge && !this.prev.nudge);
    this.coinPressed = this.latched.coin || (this.coin && !this.prev.coin);
    this.plungerPressed = this.latched.plunger || (this.plunger && !this.prev.plunger);
    this.latched = {
      jump: false,
      slash: false,
      bash: false,
      ball: false,
      confirm: false,
      pause: false,
      mute: false,
      music: false,
      nudge: false,
      plunger: false,
      coin: false,
    };
    this.plungerReleased = !this.plunger && this.prev.plunger;
    this.prev = {
      jump: this.jump,
      slash: this.slash,
      bash: this.bash,
      ball: this.ball,
      confirm: this.confirm,
      pause: this.pause,
      mute: this.mute,
      music: this.music,
      nudge: this.nudge,
      plunger: this.plunger,
      coin: this.coin,
    };
  }

  endFrame(): void {
    if (this.blocked) {
      this.confirm = false;
      this.pause = false;
      this.mute = false;
      this.music = false;
      this.coin = false;
      return;
    }
    this.confirm = this.keys.has("Enter") || this.keys.has("Space");
    this.pause = this.keys.has("Escape") || this.keys.has("KeyP");
    this.mute = this.keys.has("KeyM");
    this.music = false;
    this.coin = this.keys.has("KeyC") && this.mode === "menu";
  }

  private held(action: KeyAction): boolean {
    return this.settings.keys[action].some((code) => this.keys.has(code));
  }

  private latchPresses(before: Record<string, boolean>): void {
    if (this.jump && !before.jump) this.latched.jump = true;
    if (this.slash && !before.slash) this.latched.slash = true;
    if (this.bash && !before.bash) this.latched.bash = true;
    if (this.ball && !before.ball) this.latched.ball = true;
    if (this.confirm && !before.confirm) this.latched.confirm = true;
    if (this.pause && !before.pause) this.latched.pause = true;
    if (this.mute && !before.mute) this.latched.mute = true;
    if (this.music && !before.music) this.latched.music = true;
    if (this.nudge && !before.nudge) this.latched.nudge = true;
    if (this.plunger && !before.plunger) this.latched.plunger = true;
    if (this.coin && !before.coin) this.latched.coin = true;
  }

  private snapshotPresses(): Record<string, boolean> {
    return {
      jump: this.jump,
      slash: this.slash,
      bash: this.bash,
      ball: this.ball,
      confirm: this.confirm,
      pause: this.pause,
      mute: this.mute,
      music: this.music,
      nudge: this.nudge,
      plunger: this.plunger,
      coin: this.coin,
    };
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.blocked) return;
    const before = this.snapshotPresses();
    this.keys.add(e.code);
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
    this.syncKeys();
    this.latchPresses(before);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    this.syncKeys();
  };

  private clearAll = (): void => {
    this.keys.clear();
    this.pointers.clear();
    this.syncKeys();
    this.left = this.right = this.jump = this.slash = this.bash = this.ball = false;
    this.flipL = this.flipR = this.plunger = this.nudge = false;
  };

  private syncKeys(): void {
    const adventure = this.mode !== "pinball";
    this.left = this.held("left");
    this.right = this.held("right");
    this.up = this.keys.has("ArrowUp") || this.keys.has("KeyW");
    this.down = this.keys.has("ArrowDown") || this.keys.has("KeyS");
    if (adventure) {
      this.jump = this.held("jump");
      this.slash = this.held("slash");
      this.bash = this.held("bash");
      this.ball = this.held("ball");
      this.flipL = false;
      this.flipR = false;
      this.plunger = false;
      this.nudge = false;
    } else {
      this.jump = false;
      this.slash = false;
      this.bash = false;
      this.ball = false;
      this.flipL = this.held("flipL");
      this.flipR = this.held("flipR");
      this.plunger = this.held("plunger");
      this.nudge = this.held("nudge");
    }
    this.confirm = this.keys.has("Enter") || (this.mode === "menu" && this.keys.has("Space"));
    this.pause = this.keys.has("Escape") || this.keys.has("KeyP");
    this.mute = this.keys.has("KeyM");
    this.music = false;
    this.coin = this.keys.has("KeyI") || (this.mode === "menu" && this.keys.has("KeyC"));
    this.applyTouchFlags();
  }

  private applyTouchFlags(): void {
    for (const el of this.touchRoot.querySelectorAll<HTMLElement>("[data-act]")) {
      if (el.dataset.held !== "1") continue;
      const act = el.dataset.act;
      if (act === "left") this.left = true;
      if (act === "right") this.right = true;
      if (act === "jump") this.jump = true;
      if (act === "slash") this.slash = true;
      if (act === "bash") this.bash = true;
      if (act === "ball") this.ball = true;
      if (act === "flipL") this.flipL = true;
      if (act === "flipR") this.flipR = true;
      if (act === "plunger") this.plunger = true;
      if (act === "nudge") this.nudge = true;
      if (act === "confirm") this.confirm = true;
      if (act === "mute") this.mute = true;
      if (act === "music") this.music = true;
      if (act === "pause") this.pause = true;
      if (act === "coin") this.coin = true;
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.blocked) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    if (!target) return;
    e.preventDefault();
    this.usingTouch = true;
    const before = this.snapshotPresses();
    target.dataset.held = "1";
    target.setPointerCapture?.(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.syncKeys();
    this.latchPresses(before);
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    for (const el of this.touchRoot.querySelectorAll<HTMLElement>("[data-act]")) {
      el.dataset.held = "0";
    }
    this.syncKeys();
  };

  handleCanvasPointer(e: PointerEvent, canvas: HTMLCanvasElement, down: boolean): void {
    if (this.blocked || this.mode !== "pinball") return;
    if ((e.target as HTMLElement).closest?.("[data-act]")) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (y < rect.height * 0.12) return;
    this.usingTouch = true;
    if (down) {
      if (x < rect.width * 0.5) this.flipL = true;
      else this.flipR = true;
    }
  }

  private place(id: string, layout: "adventure" | "pinball"): string {
    const pos = this.settings[layout][id];
    const size = this.settings.touchSize;
    const opacity = this.settings.touchOpacity;
    return `left:${pos.x}%;top:${pos.y}%;right:auto;bottom:auto;transform:translate(-50%,-50%) scale(${size});opacity:${opacity}`;
  }

  private renderTouch(): void {
    const mutePause = `
      <button class="btn pause" data-act="pause">II</button>
      <button class="btn mute" data-act="mute">SFX</button>
      <button class="btn music" data-act="music">MUS</button>
    `;
    if (this.mode === "adventure") {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn move" data-act="left" style="${this.place("left", "adventure")}">LEFT</button>
        <button class="btn move" data-act="right" style="${this.place("right", "adventure")}">RIGHT</button>
        <button class="btn jump" data-act="jump" style="${this.place("jump", "adventure")}">JUMP</button>
        <button class="btn slash" data-act="slash" style="${this.place("slash", "adventure")}">SLASH</button>
        <button class="btn ball" data-act="ball" style="${this.place("ball", "adventure")}">BALL</button>
        <button class="btn bash" data-act="bash" style="${this.place("bash", "adventure")}">BASH</button>
      `;
    } else if (this.mode === "pinball") {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn flip-l" data-act="flipL" style="${this.place("flipL", "pinball")}">LEFT</button>
        <button class="btn flip-r" data-act="flipR" style="${this.place("flipR", "pinball")}">RIGHT</button>
        <button class="btn plunger" data-act="plunger" style="${this.place("plunger", "pinball")}">SHOOT</button>
        <button class="btn nudge" data-act="nudge" style="${this.place("nudge", "pinball")}">NUDGE</button>
      `;
    } else if (this.worldSelect) {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn move" data-act="left" style="left:18%;top:auto;right:auto;bottom:28px;transform:translateX(-50%);opacity:${this.settings.touchOpacity}">WORLD-</button>
        <button class="btn jump" data-act="confirm" style="left:50%;top:auto;right:auto;bottom:28px;transform:translateX(-50%);min-width:160px;height:56px;opacity:${this.settings.touchOpacity}">START</button>
        <button class="btn move" data-act="right" style="left:82%;top:auto;right:auto;bottom:28px;transform:translateX(-50%);opacity:${this.settings.touchOpacity}">WORLD+</button>
      `;
    } else {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn move" data-act="left" style="left:18%;top:auto;right:auto;bottom:28px;transform:translateX(-50%);opacity:${this.settings.touchOpacity}">LEFT</button>
        <button class="btn jump" data-act="confirm" style="left:50%;top:auto;right:auto;bottom:28px;transform:translateX(-50%);min-width:160px;height:56px;opacity:${this.settings.touchOpacity}">START</button>
        <button class="btn move" data-act="right" style="left:82%;top:auto;right:auto;bottom:28px;transform:translateX(-50%);opacity:${this.settings.touchOpacity}">RIGHT</button>
      `;
    }
  }
}
