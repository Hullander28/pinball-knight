export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: "spark" | "coin" | "dust" | "shard" | "star";
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

export class Fx {
  particles: Particle[] = [];
  floaters: Floater[] = [];
  shake = 0;
  shakeX = 0;
  shakeY = 0;
  hitstop = 0;
  flash = 0;

  burst(
    x: number,
    y: number,
    color: string,
    n = 10,
    speed = 180,
    kind: Particle["kind"] = "spark",
  ): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random());
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        life: 0.28 + Math.random() * 0.25,
        max: 0.5,
        size: 2 + Math.random() * 3,
        color,
        kind,
      });
    }
  }

  stars(x: number, y: number, n = 5): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const s = 90 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: 0.32 + Math.random() * 0.18,
        max: 0.5,
        size: 5 + Math.random() * 4,
        color: i % 2 === 0 ? "#ffe58a" : "#3ef0ff",
        kind: "star",
      });
    }
  }

  coins(x: number, y: number, n = 6): void {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 160,
        vy: -80 - Math.random() * 140,
        life: 0.55,
        max: 0.55,
        size: 5,
        color: "#f0c040",
        kind: "coin",
      });
    }
  }

  float(x: number, y: number, text: string, color = "#ffe58a"): void {
    this.floaters.push({ x, y, text, life: 0.8, color });
  }

  punch(amount = 8, stop = 0.05): void {
    this.shake = Math.max(this.shake, amount);
    this.hitstop = Math.max(this.hitstop, stop);
    this.flash = Math.max(this.flash, 0.12);
  }

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - dt * 28);
    this.shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.hitstop = Math.max(0, this.hitstop - dt);
    this.flash = Math.max(0, this.flash - dt * 2);
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === "coin" ? 420 : 260) * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= 28 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  draw(ctx: CanvasRenderingContext2D, textScale = 1): void {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      if (p.kind === "coin") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#1a120c";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (p.kind === "star") {
        drawStar(ctx, p.x, p.y, p.size, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
    const size = 16 * textScale;
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / 0.8);
      ctx.font = `900 ${size}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = Math.max(3, 4 * textScale);
      ctx.strokeStyle = "#1a120c";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "#1a120c";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
