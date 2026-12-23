import { SKINS, currentSkin, isSkinUnlocked, selectSkin, type SkinId } from "./skins";
import { loadScores, type ScoreEntry } from "./scores";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export class ArcadeUi {
  readonly scoresRoot: HTMLElement;
  readonly initialsRoot: HTMLElement;
  readonly armorRoot: HTMLElement;
  private scoresOpen = false;
  private armorOpen = false;
  private initialsOpen = false;
  private letters = ["A", "A", "A"];
  private slot = 0;
  private onInitials: ((initials: string) => void) | null = null;
  private onArmor: ((id: SkinId) => void) | null = null;
  private keyHandler = (e: KeyboardEvent) => this.onKey(e);

  constructor(host: HTMLElement) {
    this.scoresRoot = this.panel(host, "scores-panel");
    this.initialsRoot = this.panel(host, "initials-panel");
    this.armorRoot = this.panel(host, "armor-panel");
    window.addEventListener("keydown", this.keyHandler, true);
  }

  isBlocking(): boolean {
    return this.scoresOpen || this.armorOpen || this.initialsOpen;
  }

  scoresVisible(): boolean {
    return this.scoresOpen;
  }

  armorVisible(): boolean {
    return this.armorOpen;
  }

  initialsVisible(): boolean {
    return this.initialsOpen;
  }

  showScores(): void {
    this.scoresOpen = true;
    this.scoresRoot.hidden = false;
    this.renderScores();
  }

  hideScores(): void {
    this.scoresOpen = false;
    this.scoresRoot.hidden = true;
  }

  showArmor(onPick: (id: SkinId) => void): void {
    this.onArmor = onPick;
    this.armorOpen = true;
    this.armorRoot.hidden = false;
    this.renderArmor();
  }

  hideArmor(): void {
    this.armorOpen = false;
    this.armorRoot.hidden = true;
  }

  showInitials(onDone: (initials: string) => void): void {
    this.onInitials = onDone;
    this.letters = ["A", "A", "A"];
    this.slot = 0;
    this.initialsOpen = true;
    this.initialsRoot.hidden = false;
    this.renderInitials();
  }

  hideInitials(): void {
    this.initialsOpen = false;
    this.initialsRoot.hidden = true;
    this.onInitials = null;
  }

  currentInitials(): string {
    return this.letters.join("");
  }

  private panel(host: HTMLElement, id: string): HTMLElement {
    const el = document.createElement("div");
    el.id = id;
    el.hidden = true;
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
    host.appendChild(el);
    return el;
  }

  private renderScores(): void {
    const rows = loadScores();
    this.scoresRoot.innerHTML = `
      <div class="arcade-card" role="dialog" aria-label="High scores">
        <header>
          <strong>HIGH SCORES</strong>
          <button type="button" data-close>CLOSE</button>
        </header>
        <ol class="score-list">
          ${rows.length === 0 ? `<li class="empty">NO SCORES YET</li>` : rows.map((row, i) => scoreRow(row, i)).join("")}
        </ol>
      </div>
    `;
    this.scoresRoot.querySelector("[data-close]")?.addEventListener("click", () => this.hideScores());
  }

  private renderArmor(): void {
    const selected = currentSkin();
    this.armorRoot.innerHTML = `
      <div class="arcade-card" role="dialog" aria-label="Armor">
        <header>
          <strong>ARMOR</strong>
          <button type="button" data-close>CLOSE</button>
        </header>
        <div class="armor-list">
          ${SKINS.map((skin) => {
            const open = isSkinUnlocked(skin.id);
            return `<button type="button" data-skin="${skin.id}" class="${skin.id === selected ? "on" : ""}" ${open ? "" : "disabled"}>
              <i style="background:${skin.swatch}"></i>
              <span>${skin.name}</span>
              <b>${open ? (skin.id === selected ? "WORN" : "SELECT") : "LOCKED"}</b>
            </button>`;
          }).join("")}
        </div>
      </div>
    `;
    this.armorRoot.querySelector("[data-close]")?.addEventListener("click", () => this.hideArmor());
    for (const btn of this.armorRoot.querySelectorAll<HTMLButtonElement>("[data-skin]")) {
      btn.addEventListener("click", () => {
        const id = btn.dataset.skin as SkinId;
        if (!selectSkin(id)) return;
        this.onArmor?.(id);
        this.renderArmor();
      });
    }
  }

  private renderInitials(): void {
    this.initialsRoot.innerHTML = `
      <div class="arcade-card initials-card" role="dialog" aria-label="Enter initials">
        <header><strong>NEW HIGH SCORE</strong></header>
        <p class="hint">Pick 3 letters. Arrows or tap.</p>
        <div class="initials-row">
          ${this.letters.map((ch, i) => `
            <div class="initial-slot${i === this.slot ? " on" : ""}">
              <button type="button" data-up="${i}">▲</button>
              <b>${ch}</b>
              <button type="button" data-down="${i}">▼</button>
            </div>
          `).join("")}
        </div>
        <div class="letter-grid">
          ${LETTERS.split("").map((ch) => `<button type="button" data-letter="${ch}">${ch}</button>`).join("")}
        </div>
        <footer>
          <button type="button" data-left>LEFT</button>
          <button type="button" data-ok>ENTER</button>
          <button type="button" data-right>RIGHT</button>
        </footer>
      </div>
    `;
    for (const btn of this.initialsRoot.querySelectorAll<HTMLButtonElement>("[data-up]")) {
      btn.addEventListener("click", () => {
        this.slot = Number(btn.dataset.up);
        this.nudgeLetter(1);
      });
    }
    for (const btn of this.initialsRoot.querySelectorAll<HTMLButtonElement>("[data-down]")) {
      btn.addEventListener("click", () => {
        this.slot = Number(btn.dataset.down);
        this.nudgeLetter(-1);
      });
    }
    for (const btn of this.initialsRoot.querySelectorAll<HTMLButtonElement>("[data-letter]")) {
      btn.addEventListener("click", () => {
        this.letters[this.slot] = btn.dataset.letter ?? "A";
        this.slot = Math.min(2, this.slot + 1);
        this.renderInitials();
      });
    }
    this.initialsRoot.querySelector("[data-left]")?.addEventListener("click", () => {
      this.slot = (this.slot + 2) % 3;
      this.renderInitials();
    });
    this.initialsRoot.querySelector("[data-right]")?.addEventListener("click", () => {
      this.slot = (this.slot + 1) % 3;
      this.renderInitials();
    });
    this.initialsRoot.querySelector("[data-ok]")?.addEventListener("click", () => this.finishInitials());
  }

  private onKey(e: KeyboardEvent): void {
    if (this.initialsOpen) {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "ArrowUp" || e.code === "KeyW") this.nudgeLetter(1);
      else if (e.code === "ArrowDown" || e.code === "KeyS") this.nudgeLetter(-1);
      else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        this.slot = (this.slot + 2) % 3;
        this.renderInitials();
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        this.slot = (this.slot + 1) % 3;
        this.renderInitials();
      } else if (e.code === "Enter" || e.code === "Space") this.finishInitials();
      else if (e.key.length === 1 && /[a-z0-9]/i.test(e.key)) {
        this.letters[this.slot] = e.key.toUpperCase();
        this.slot = Math.min(2, this.slot + 1);
        this.renderInitials();
      }
      return;
    }
    if ((this.scoresOpen || this.armorOpen) && (e.code === "Escape" || e.code === "Enter")) {
      e.preventDefault();
      this.hideScores();
      this.hideArmor();
    }
  }

  private nudgeLetter(dir: number): void {
    const index = Math.max(0, LETTERS.indexOf(this.letters[this.slot]));
    this.letters[this.slot] = LETTERS[(index + dir + LETTERS.length) % LETTERS.length];
    this.renderInitials();
  }

  private finishInitials(): void {
    const value = this.letters.join("");
    const done = this.onInitials;
    this.hideInitials();
    done?.(value);
  }
}

function scoreRow(row: ScoreEntry, index: number): string {
  return `<li><b>${index + 1}. ${row.initials}</b><span>${row.score}</span><em>W${row.world}</em><i>${row.rank}</i></li>`;
}
