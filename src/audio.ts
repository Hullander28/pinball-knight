type Wave = OscillatorType;

export class AudioBus {
  private ctx: AudioContext | null = null;
  muted = false;
  private master: GainNode | null = null;

  unlock(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.22;
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private tone(
    freq: number,
    dur: number,
    type: Wave,
    gain = 0.5,
    slide = 0,
    delay = 0,
  ): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, gain = 0.3, hp = 800): void {
    if (!this.ctx || !this.master || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start();
  }

  slash(): void {
    this.tone(620, 0.09, "sawtooth", 0.28, -280);
    this.noise(0.07, 0.16, 1400);
  }

  bash(): void {
    this.tone(180, 0.12, "square", 0.32, -60);
    this.noise(0.08, 0.2, 400);
  }

  hit(): void {
    this.tone(240, 0.08, "square", 0.3, -120);
    this.noise(0.06, 0.22, 600);
  }

  jump(): void {
    this.tone(320, 0.1, "triangle", 0.22, 180);
  }

  coin(): void {
    this.tone(880, 0.07, "square", 0.22);
    this.tone(1320, 0.1, "square", 0.18, 0, 0.05);
  }

  kick(): void {
    this.tone(180, 0.06, "square", 0.34, 220);
    this.noise(0.05, 0.22, 500);
    this.tone(640, 0.08, "triangle", 0.16, -80, 0.02);
  }

  orbit(): void {
    this.tone(740, 0.07, "square", 0.2);
    this.tone(988, 0.08, "square", 0.18, 0, 0.06);
    this.tone(1318, 0.12, "triangle", 0.16, 0, 0.12);
  }

  multiball(): void {
    this.tone(523, 0.1, "square", 0.22);
    this.tone(659, 0.1, "square", 0.22, 0, 0.08);
    this.tone(784, 0.12, "square", 0.22, 0, 0.16);
    this.tone(1046, 0.2, "triangle", 0.2, 0, 0.26);
  }

  bumper(): void {
    this.tone(520, 0.08, "square", 0.28, 80);
    this.tone(780, 0.1, "triangle", 0.18, 0, 0.03);
  }

  flipper(): void {
    this.tone(140, 0.05, "square", 0.28, -40);
    this.noise(0.03, 0.12, 300);
  }

  plunger(): void {
    this.tone(90, 0.18, "sawtooth", 0.3, 220);
    this.noise(0.1, 0.16, 200);
  }

  tilt(): void {
    this.tone(110, 0.35, "square", 0.28, -30);
    this.tone(116, 0.35, "square", 0.22, -20);
  }

  drain(): void {
    this.tone(300, 0.28, "triangle", 0.28, -220);
  }

  shatter(): void {
    this.noise(0.28, 0.35, 500);
    this.tone(180, 0.3, "sawtooth", 0.25, -100);
    this.tone(420, 0.18, "square", 0.18, -200, 0.05);
  }

  skill(): void {
    this.tone(660, 0.08, "square", 0.22);
    this.tone(880, 0.08, "square", 0.22, 0, 0.07);
    this.tone(1174, 0.14, "square", 0.22, 0, 0.14);
  }

  hurt(): void {
    this.tone(160, 0.16, "sawtooth", 0.3, -80);
  }

  ball(): void {
    this.tone(200, 0.08, "triangle", 0.18, 80);
  }

  victory(): void {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.16, "square", 0.22, 0, i * 0.12));
  }

  ui(): void {
    this.tone(440, 0.06, "square", 0.16);
  }

  gameover(): void {
    this.tone(220, 0.2, "triangle", 0.25, -40);
    this.tone(165, 0.28, "triangle", 0.22, -30, 0.16);
  }
}
