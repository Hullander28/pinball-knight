import {
  playButtons,
  type ControlSettings,
  type KeyAction,
} from "./controls";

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
  shop = false;
  hudButtons = false;
  pauseMenu = false;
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
  private pointerButtons = new Map<number, string>();
  private canvasFlips = new Map<number, "flipL" | "flipR">();
  private settings: ControlSettings;
  private rendered = false;
  private renderedPause = false;
  private viewW = typeof window === "undefined" ? 390 : window.innerWidth;
  private viewH = typeof window === "undefined" ? 844 : window.innerHeight;

  constructor(touchRoot: HTMLElement, settings: ControlSettings) {
    this.touchRoot = touchRoot;
    this.settings = settings;
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.clearAll);
    window.addEventListener("resize", this.onResize);
    this.touchRoot.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
    this.touchRoot.addEventListener("lostpointercapture", this.onLostCapture, true);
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
    this.renderTouch(true);
  }

  setMode(mode: ControlMode, worldSelect = mode === "menu", shop = false): void {
    if (this.mode === mode && this.worldSelect === worldSelect && this.shop === shop && this.rendered && this.renderedPause === this.pauseMenu) return;
    this.mode = mode;
    this.worldSelect = worldSelect;
    this.shop = shop;
    this.renderTouch(true);
  }

  setHudButtons(show: boolean): void {
    if (this.hudButtons === show && this.rendered) return;
    this.hudButtons = show;
    if (this.rendered && !this.touchRoot.hidden) this.renderTouch(true);
  }

  showTouch(show: boolean): void {
    const hidden = !show;
    if (this.touchRoot.hidden === hidden) {
      if (show && !this.rendered) this.renderTouch(true);
      return;
    }
    this.touchRoot.hidden = hidden;
    if (show) this.renderTouch(true);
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

  private onResize = (): void => {
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    if (this.rendered && !this.touchRoot.hidden) this.relayout();
  };

  private clearAll = (): void => {
    this.keys.clear();
    this.pointers.clear();
    this.pointerButtons.clear();
    this.canvasFlips.clear();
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
    const heldActs = new Set(this.pointerButtons.values());
    for (const act of heldActs) this.applyAct(act);
    for (const side of this.canvasFlips.values()) {
      if (side === "flipL") this.flipL = true;
      if (side === "flipR") this.flipR = true;
    }
    for (const el of this.touchRoot.querySelectorAll<HTMLElement>("[data-act]")) {
      el.dataset.held = heldActs.has(el.dataset.act ?? "") ? "1" : "0";
    }
  }

  private applyAct(act: string): void {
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

  private onPointerDown = (e: PointerEvent): void => {
    if (this.blocked) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    if (!target?.dataset.act) return;
    e.preventDefault();
    this.usingTouch = true;
    const before = this.snapshotPresses();
    this.pointerButtons.set(e.pointerId, target.dataset.act);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic test events may not own an active pointer.
    }
    this.syncKeys();
    this.latchPresses(before);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.pointerButtons.has(e.pointerId) && !this.pointers.has(e.pointerId)) return;
    this.releasePointer(e.pointerId);
  };

  private onLostCapture = (e: PointerEvent): void => {
    if (!this.pointerButtons.has(e.pointerId)) return;
    this.releasePointer(e.pointerId);
  };

  private releasePointer(pointerId: number): void {
    this.pointers.delete(pointerId);
    this.pointerButtons.delete(pointerId);
    this.syncKeys();
  }

  handleCanvasPointer(e: PointerEvent, canvas: HTMLCanvasElement, down: boolean): void {
    if (this.blocked || this.mode !== "pinball") return;
    if ((e.target as HTMLElement).closest?.("[data-act]")) return;
    if (!down) {
      if (this.canvasFlips.delete(e.pointerId)) this.syncKeys();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (y < rect.height * 0.12) return;
    this.usingTouch = true;
    this.canvasFlips.set(e.pointerId, x < rect.width * 0.5 ? "flipL" : "flipR");
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic test events may not own an active pointer.
    }
    this.syncKeys();
  }

  private place(id: string, layout: "adventure" | "pinball"): string {
    const pos = playButtons(this.settings, layout, this.viewW, this.viewH)[id];
    const size = this.settings.touchSize;
    const opacity = this.settings.touchOpacity;
    const sab = typeof document === "undefined" ? 0 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sab")) || 0;
    const landscape = this.viewW > this.viewH && this.viewH < 520;
    const half = layout === "adventure" ? (landscape ? 24 : this.viewW >= 900 ? 34 : 32) : 48;
    const maxY = 100 - ((sab + half + 6) / Math.max(1, this.viewH)) * 100;
    const y = Math.min(pos.y, Math.max(12, maxY));
    return `left:${pos.x}%;top:${y}%;right:auto;bottom:auto;transform:translate(-50%,-50%) scale(${size});opacity:${opacity}`;
  }

  private relayout(): void {
    if (this.mode === "adventure") {
      for (const id of ["left", "right", "jump", "slash", "ball", "bash"]) {
        const el = this.touchRoot.querySelector<HTMLElement>(`[data-act="${id}"]`);
        if (el) el.setAttribute("style", this.place(id, "adventure"));
      }
    } else if (this.mode === "pinball") {
      for (const id of ["flipL", "flipR", "plunger", "nudge"]) {
        const el = this.touchRoot.querySelector<HTMLElement>(`[data-act="${id}"]`);
        if (el) el.setAttribute("style", this.place(id, "pinball"));
      }
    }
  }

  private renderTouch(force = false): void {
    if (!force && this.rendered && this.pointerButtons.size > 0) return;
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    const mutePause = this.hudButtons
      ? `
      <button class="btn pause" data-act="pause">II</button>
      <button class="btn mute" data-act="mute">SFX</button>
      <button class="btn music" data-act="music">MUS</button>
    `
      : "";
    if (this.mode === "adventure") {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn move" data-act="left" style="${this.place("left", "adventure")}">LEFT</button>
        <button class="btn move" data-act="right" style="${this.place("right", "adventure")}">RIGHT</button>
        <button class="btn jump" data-act="jump" style="${this.place("jump", "adventure")}">JUMP</button>
        <button class="btn slash" data-act="slash" style="${this.place("slash", "adventure")}">SWORD</button>
        <button class="btn ball" data-act="ball" style="${this.place("ball", "adventure")}">BALL</button>
        <button class="btn bash" data-act="bash" style="${this.place("bash", "adventure")}">BASH</button>
      `;
    } else if (this.mode === "pinball") {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn flip-l" data-act="flipL" style="${this.place("flipL", "pinball")}">LEFT</button>
        <button class="btn flip-r" data-act="flipR" style="${this.place("flipR", "pinball")}">RIGHT</button>
        <button class="btn plunger" data-act="plunger" style="${this.place("plunger", "pinball")}">LAUNCH</button>
        <button class="btn nudge" data-act="nudge" style="${this.place("nudge", "pinball")}">NUDGE</button>
      `;
    } else if (this.shop) {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn move" data-act="left" style="left:18%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);opacity:${this.settings.touchOpacity}">LEFT</button>
        <button class="btn jump" data-act="confirm" style="left:50%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);min-width:148px;height:56px;opacity:${this.settings.touchOpacity}">BUY</button>
        <button class="btn move" data-act="right" style="left:82%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);opacity:${this.settings.touchOpacity}">RIGHT</button>
      `;
    } else if (this.worldSelect) {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn move" data-act="left" style="left:18%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);opacity:${this.settings.touchOpacity}">WORLD-</button>
        <button class="btn jump" data-act="confirm" style="left:50%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);min-width:148px;height:56px;opacity:${this.settings.touchOpacity}">START</button>
        <button class="btn move" data-act="right" style="left:82%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);opacity:${this.settings.touchOpacity}">WORLD+</button>
      `;
    } else {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn move" data-act="left" style="left:18%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);opacity:${this.settings.touchOpacity}">LEFT</button>
        <button class="btn jump" data-act="confirm" style="left:50%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);min-width:148px;height:56px;opacity:${this.settings.touchOpacity}">${this.pauseMenu ? "RESUME" : "START"}</button>
        <button class="btn move" data-act="right" style="left:82%;top:auto;right:auto;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);opacity:${this.settings.touchOpacity}">RIGHT</button>
      `;
    }
    this.rendered = true;
    this.renderedPause = this.pauseMenu;
    this.applyTouchFlags();
  }
}
