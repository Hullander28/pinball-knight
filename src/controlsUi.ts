import {
  ADVENTURE_BUTTONS,
  KEY_ACTIONS,
  PINBALL_BUTTONS,
  bindingLabel,
  defaultSettings,
  loadSettings,
  mirrorButtons,
  saveSettings,
  type ControlSettings,
  type KeyAction,
  type TouchLayout,
} from "./controls";

export class ControlsUi {
  readonly root: HTMLElement;
  private settings: ControlSettings;
  private open = false;
  private layout: TouchLayout = "adventure";
  private placing = false;
  private draft: ControlSettings;
  private listening: KeyAction | null = null;
  private onChange: (settings: ControlSettings) => void;
  private onOpenChange: (open: boolean) => void;
  private audioState: () => { musicMuted: boolean; sfxMuted: boolean };
  private onAudio: (kind: "music" | "sfx", muted: boolean) => void;

  constructor(
    host: HTMLElement,
    onChange: (settings: ControlSettings) => void,
    onOpenChange: (open: boolean) => void,
    audioState: () => { musicMuted: boolean; sfxMuted: boolean },
    onAudio: (kind: "music" | "sfx", muted: boolean) => void,
  ) {
    this.settings = loadSettings();
    this.draft = structuredClone(this.settings);
    this.onChange = onChange;
    this.onOpenChange = onOpenChange;
    this.audioState = audioState;
    this.onAudio = onAudio;
    this.root = document.createElement("div");
    this.root.id = "controls-panel";
    this.root.hidden = true;
    host.appendChild(this.root);
    this.root.addEventListener("pointerdown", (e) => e.stopPropagation());
    window.addEventListener("keydown", this.onKey, true);
    this.render();
  }

  current(): ControlSettings {
    return this.settings;
  }

  isOpen(): boolean {
    return this.open;
  }

  show(layout: TouchLayout = "adventure"): void {
    this.layout = layout;
    this.draft = structuredClone(this.settings);
    this.placing = false;
    this.listening = null;
    this.open = true;
    this.root.hidden = false;
    this.render();
    this.onOpenChange(true);
  }

  hide(savePlacement = false): void {
    if (savePlacement) this.commit();
    this.open = false;
    this.placing = false;
    this.listening = null;
    this.root.hidden = true;
    this.onOpenChange(false);
  }

  private commit(): void {
    this.settings = structuredClone(this.draft);
    saveSettings(this.settings);
    this.onChange(this.settings);
  }

  private onKey = (e: KeyboardEvent): void => {
    if (!this.open || !this.listening) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.code === "Escape") {
      this.listening = null;
      this.render();
      return;
    }
    const action = this.listening;
    const previous = this.draft.keys[action][0];
    for (const other of KEY_ACTIONS) {
      if (other.id === action) continue;
      if (other.group !== KEY_ACTIONS.find((item) => item.id === action)?.group) continue;
      this.draft.keys[other.id] = this.draft.keys[other.id].map((code) => (code === e.code ? previous : code));
    }
    this.draft.keys[action] = [e.code];
    this.listening = null;
    this.commit();
    this.render();
  };

  private render(): void {
    if (!this.open) return;
    const sizePct = Math.round(this.draft.touchSize * 100);
    const opacityPct = Math.round(this.draft.touchOpacity * 100);
    this.root.innerHTML = `
      <div class="controls-card${this.placing ? " placing" : ""}" role="dialog" aria-label="Controls">
        <header>
          <strong>CONTROLS</strong>
          <button type="button" data-close>CLOSE</button>
        </header>
        <section>
          <h2>Touch</h2>
          <label>Button size <span>${sizePct}%</span>
            <input data-size type="range" min="75" max="140" step="1" value="${sizePct}" />
          </label>
          <label>Button opacity <span>${opacityPct}%</span>
            <input data-opacity type="range" min="25" max="100" step="1" value="${opacityPct}" />
          </label>
          <label class="check"><input data-hand type="checkbox" ${this.draft.leftHanded ? "checked" : ""} /> Swap left / right hands</label>
          <div class="row">
            <button type="button" data-layout="adventure" class="${this.layout === "adventure" ? "on" : ""}">On-foot pads</button>
            <button type="button" data-layout="pinball" class="${this.layout === "pinball" ? "on" : ""}">Pinball pads</button>
          </div>
          <div class="row">
            <button type="button" data-place>${this.placing ? "Placing…" : "Drag to place"}</button>
            <button type="button" data-save ${this.placing ? "" : "disabled"}>Save layout</button>
          </div>
        </section>
        <section>
          <h2>Audio</h2>
          <label class="check"><input data-music type="checkbox" ${this.audioState().musicMuted ? "" : "checked"} /> Music</label>
          <label class="check"><input data-sfx type="checkbox" ${this.audioState().sfxMuted ? "" : "checked"} /> Sound effects</label>
        </section>
        <section>
          <h2>Keyboard</h2>
          <p class="hint">${this.listening ? "Press a key. Esc cancels." : "Click an action, then press a key."}</p>
          <div class="binds">
            ${KEY_ACTIONS.map((action) => `
              <button type="button" data-bind="${action.id}" class="${this.listening === action.id ? "listen" : ""}">
                <span>${action.label}</span>
                <b>${this.listening === action.id ? "…" : bindingLabel(this.draft.keys[action.id])}</b>
              </button>
            `).join("")}
          </div>
        </section>
        <footer>
          <button type="button" data-reset>Reset Defaults</button>
        </footer>
      </div>
      ${this.placing ? `<div class="place-layer" data-place-layer></div>` : ""}
    `;
    this.bind();
    if (this.placing) this.renderPlacePads();
  }

  private bind(): void {
    this.root.querySelector("[data-close]")?.addEventListener("click", () => this.hide(this.placing));
    this.root.querySelector("[data-reset]")?.addEventListener("click", () => {
      this.draft = defaultSettings();
      this.placing = false;
      this.listening = null;
      this.commit();
      this.render();
    });
    this.root.querySelector("[data-size]")?.addEventListener("input", (e) => {
      const input = e.target as HTMLInputElement;
      this.draft.touchSize = Number(input.value) / 100;
      const label = input.parentElement?.querySelector("span");
      if (label) label.textContent = `${input.value}%`;
      this.commit();
    });
    this.root.querySelector("[data-opacity]")?.addEventListener("input", (e) => {
      const input = e.target as HTMLInputElement;
      this.draft.touchOpacity = Number(input.value) / 100;
      const label = input.parentElement?.querySelector("span");
      if (label) label.textContent = `${input.value}%`;
      this.commit();
    });
    this.root.querySelector("[data-music]")?.addEventListener("change", (e) => {
      this.onAudio("music", !(e.target as HTMLInputElement).checked);
    });
    this.root.querySelector("[data-sfx]")?.addEventListener("change", (e) => {
      this.onAudio("sfx", !(e.target as HTMLInputElement).checked);
    });
    this.root.querySelector("[data-hand]")?.addEventListener("change", (e) => {
      const left = (e.target as HTMLInputElement).checked;
      if (left !== this.draft.leftHanded) {
        this.draft.adventure = mirrorButtons(this.draft.adventure);
        this.draft.pinball = mirrorButtons(this.draft.pinball);
      }
      this.draft.leftHanded = left;
      this.commit();
      this.render();
    });
    for (const btn of this.root.querySelectorAll<HTMLButtonElement>("[data-layout]")) {
      btn.addEventListener("click", () => {
        this.layout = btn.dataset.layout === "pinball" ? "pinball" : "adventure";
        this.render();
      });
    }
    this.root.querySelector("[data-place]")?.addEventListener("click", () => {
      this.placing = true;
      this.render();
    });
    this.root.querySelector("[data-save]")?.addEventListener("click", () => {
      this.placing = false;
      this.commit();
      this.render();
    });
    for (const btn of this.root.querySelectorAll<HTMLButtonElement>("[data-bind]")) {
      btn.addEventListener("click", () => {
        this.listening = btn.dataset.bind as KeyAction;
        this.render();
      });
    }
  }

  private renderPlacePads(): void {
    const layer = this.root.querySelector<HTMLElement>("[data-place-layer]");
    if (!layer) return;
    const ids = this.layout === "adventure" ? ADVENTURE_BUTTONS : PINBALL_BUTTONS;
    const positions = this.layout === "adventure" ? this.draft.adventure : this.draft.pinball;
    layer.innerHTML = ids
      .map((id) => {
        const pos = positions[id];
        return `<button type="button" class="place-pad" data-pad="${id}" style="left:${pos.x}%;top:${pos.y}%;transform:translate(-50%,-50%) scale(${this.draft.touchSize});opacity:${this.draft.touchOpacity}">${id.toUpperCase()}</button>`;
      })
      .join("");
    for (const pad of layer.querySelectorAll<HTMLElement>("[data-pad]")) {
      pad.addEventListener("pointerdown", (e) => this.startDrag(e, pad));
    }
  }

  private startDrag(e: PointerEvent, pad: HTMLElement): void {
    e.preventDefault();
    const id = pad.dataset.pad;
    if (!id) return;
    pad.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const x = Math.max(6, Math.min(94, (ev.clientX / window.innerWidth) * 100));
      const y = Math.max(10, Math.min(94, (ev.clientY / window.innerHeight) * 100));
      const positions = this.layout === "adventure" ? this.draft.adventure : this.draft.pinball;
      positions[id] = { x, y };
      pad.style.left = `${x}%`;
      pad.style.top = `${y}%`;
    };
    const up = () => {
      pad.removeEventListener("pointermove", move);
      pad.removeEventListener("pointerup", up);
    };
    pad.addEventListener("pointermove", move);
    pad.addEventListener("pointerup", up);
  }
}

