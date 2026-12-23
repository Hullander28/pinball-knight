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
  coin = false;

  jumpPressed = false;
  slashPressed = false;
  bashPressed = false;
  ballPressed = false;
  confirmPressed = false;
  pausePressed = false;
  mutePressed = false;
  nudgePressed = false;
  plungerReleased = false;
  coinPressed = false;

  usingTouch = false;
  mode: ControlMode = "menu";

  private keys = new Set<string>();
  private prev = {
    jump: false,
    slash: false,
    bash: false,
    ball: false,
    confirm: false,
    pause: false,
    mute: false,
    nudge: false,
    plunger: false,
    coin: false,
  };
  private touchRoot: HTMLElement;
  private pointers = new Map<number, { x: number; y: number }>();

  constructor(touchRoot: HTMLElement) {
    this.touchRoot = touchRoot;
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

  setMode(mode: ControlMode): void {
    this.mode = mode;
    this.renderTouch();
  }

  showTouch(show: boolean): void {
    this.touchRoot.hidden = !show;
    if (show) this.renderTouch();
  }

  beginFrame(): void {
    this.jumpPressed = this.jump && !this.prev.jump;
    this.slashPressed = this.slash && !this.prev.slash;
    this.bashPressed = this.bash && !this.prev.bash;
    this.ballPressed = this.ball && !this.prev.ball;
    this.confirmPressed = this.confirm && !this.prev.confirm;
    this.pausePressed = this.pause && !this.prev.pause;
    this.mutePressed = this.mute && !this.prev.mute;
    this.nudgePressed = this.nudge && !this.prev.nudge;
    this.coinPressed = this.coin && !this.prev.coin;
    this.plungerReleased = !this.plunger && this.prev.plunger;
    this.prev = {
      jump: this.jump,
      slash: this.slash,
      bash: this.bash,
      ball: this.ball,
      confirm: this.confirm,
      pause: this.pause,
      mute: this.mute,
      nudge: this.nudge,
      plunger: this.plunger,
      coin: this.coin,
    };
  }

  endFrame(): void {
    this.confirm = this.keys.has("Enter") || this.keys.has("Space");
    this.pause = this.keys.has("Escape") || this.keys.has("KeyP");
    this.mute = this.keys.has("KeyM");
    this.coin = this.keys.has("KeyC") && this.mode === "menu";
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
    this.syncKeys();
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
    const k = this.keys;
    const adventure = this.mode !== "pinball";
    this.left = k.has("ArrowLeft") || k.has("KeyA");
    this.right = k.has("ArrowRight") || k.has("KeyD");
    this.up = k.has("ArrowUp") || k.has("KeyW");
    this.down = k.has("ArrowDown") || k.has("KeyS");
    this.jump = k.has("Space") || k.has("KeyZ") && false;
    if (adventure) {
      this.jump = k.has("Space");
      this.slash = k.has("KeyZ") || k.has("KeyJ");
      this.bash = k.has("KeyC") || k.has("KeyL");
      this.ball = k.has("KeyX") || k.has("KeyK") || k.has("ArrowDown") || k.has("KeyS");
      this.flipL = false;
      this.flipR = false;
      this.plunger = false;
      this.nudge = false;
    } else {
      this.jump = false;
      this.slash = false;
      this.bash = false;
      this.ball = false;
      this.flipL = k.has("KeyA") || k.has("ArrowLeft") || k.has("ShiftLeft");
      this.flipR = k.has("KeyD") || k.has("ArrowRight") || k.has("ShiftRight") || k.has("Slash");
      this.plunger = k.has("Space") || k.has("ArrowDown") || k.has("KeyS");
      this.nudge = k.has("ArrowUp") || k.has("KeyW");
    }
    this.confirm = k.has("Enter") || (this.mode === "menu" && k.has("Space"));
    this.pause = k.has("Escape") || k.has("KeyP");
    this.mute = k.has("KeyM");
    this.coin = k.has("KeyI") || (this.mode === "menu" && k.has("KeyC"));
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
      if (act === "pause") this.pause = true;
      if (act === "coin") this.coin = true;
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    if (!target) return;
    e.preventDefault();
    this.usingTouch = true;
    target.dataset.held = "1";
    target.setPointerCapture?.(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.syncKeys();
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    for (const el of this.touchRoot.querySelectorAll<HTMLElement>("[data-act]")) {
      el.dataset.held = "0";
    }
    this.syncKeys();
  };

  handleCanvasPointer(e: PointerEvent, canvas: HTMLCanvasElement, down: boolean): void {
    if (this.mode !== "pinball") return;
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

  private renderTouch(): void {
    const mutePause = `
      <button class="btn pause" data-act="pause">II</button>
      <button class="btn mute" data-act="mute">SND</button>
    `;
    if (this.mode === "adventure") {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn flip-l" data-act="left">LEFT</button>
        <button class="btn jump" data-act="jump">JUMP</button>
        <button class="btn slash" data-act="slash">SLASH</button>
        <button class="btn ball" data-act="ball">BALL</button>
        <button class="btn bash" data-act="bash">BASH</button>
        <button class="btn" data-act="right" style="left:max(112px, env(safe-area-inset-left));bottom:max(16px, env(safe-area-inset-bottom));width:72px;height:72px;border-radius:50%;">RIGHT</button>
      `;
    } else if (this.mode === "pinball") {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn flip-l" data-act="flipL">LEFT</button>
        <button class="btn flip-r" data-act="flipR">RIGHT</button>
        <button class="btn plunger" data-act="plunger">SHOOT</button>
        <button class="btn nudge" data-act="nudge">NUDGE</button>
      `;
    } else {
      this.touchRoot.innerHTML = `
        ${mutePause}
        <button class="btn jump" data-act="confirm" style="right:50%;transform:translateX(50%);bottom:28px;min-width:160px;height:56px;">START</button>
      `;
    }
  }
}
