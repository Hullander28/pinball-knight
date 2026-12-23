type Wave = OscillatorType;

export type MusicTrack = "title" | "world1" | "world2" | "world3" | "boss" | "off";

interface AudioSave {
  musicMuted: boolean;
  sfxMuted: boolean;
}

interface TrackDef {
  bpm: number;
  lead: number[];
  bass: number[];
  arp: number[];
  kick: number[];
  hat: number[];
  leadWave: Wave;
  bassWave: Wave;
}

const AUDIO_KEY = "pinball-knight-audio-v1";

const TRACKS: Record<Exclude<MusicTrack, "off">, TrackDef> = {
  title: {
    bpm: 118,
    leadWave: "square",
    bassWave: "triangle",
    lead: [72, 0, 76, 79, 84, 79, 76, 0, 74, 0, 77, 81, 86, 81, 77, 74, 72, 76, 79, 84, 83, 79, 76, 72, 71, 74, 77, 83, 81, 77, 74, 71],
    bass: [48, 48, 48, 48, 43, 43, 43, 43, 45, 45, 45, 45, 47, 47, 43, 43, 48, 48, 48, 48, 43, 43, 43, 43, 41, 41, 41, 41, 43, 43, 47, 47],
    arp: [84, 88, 91, 88, 83, 86, 91, 86, 81, 84, 89, 84, 83, 86, 89, 86, 84, 88, 91, 96, 83, 86, 91, 95, 81, 84, 89, 93, 83, 86, 91, 95],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0],
  },
  world1: {
    bpm: 132,
    leadWave: "square",
    bassWave: "triangle",
    lead: [76, 79, 81, 79, 76, 72, 74, 76, 79, 0, 81, 84, 83, 81, 79, 76, 74, 76, 79, 81, 79, 76, 74, 72, 71, 74, 76, 79, 81, 79, 76, 74],
    bass: [48, 0, 48, 55, 48, 0, 52, 55, 43, 0, 43, 50, 43, 0, 47, 50, 45, 0, 45, 52, 45, 0, 48, 52, 47, 0, 47, 54, 43, 0, 47, 50],
    arp: [88, 91, 93, 91, 88, 84, 86, 88, 86, 91, 95, 91, 86, 83, 86, 91, 84, 88, 91, 88, 84, 81, 84, 88, 83, 86, 91, 95, 86, 91, 95, 98],
    kick: [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0],
    hat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0],
  },
  world2: {
    bpm: 142,
    leadWave: "sawtooth",
    bassWave: "sawtooth",
    lead: [64, 64, 67, 64, 70, 67, 64, 62, 64, 67, 70, 72, 70, 67, 64, 0, 62, 62, 65, 62, 69, 65, 62, 60, 64, 67, 70, 74, 72, 70, 67, 64],
    bass: [40, 40, 40, 47, 40, 40, 43, 47, 38, 38, 38, 45, 38, 38, 41, 45, 36, 36, 36, 43, 36, 36, 40, 43, 40, 40, 47, 47, 43, 43, 40, 38],
    arp: [76, 79, 82, 79, 76, 72, 76, 79, 74, 77, 81, 77, 74, 70, 74, 77, 72, 76, 79, 76, 72, 69, 72, 76, 76, 79, 84, 79, 76, 72, 76, 82],
    kick: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
    hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  world3: {
    bpm: 108,
    leadWave: "triangle",
    bassWave: "sine",
    lead: [69, 0, 72, 76, 74, 72, 69, 0, 67, 0, 71, 74, 72, 71, 67, 0, 65, 69, 72, 77, 76, 72, 69, 65, 64, 67, 71, 76, 74, 71, 67, 64],
    bass: [45, 0, 45, 0, 45, 0, 52, 0, 43, 0, 43, 0, 43, 0, 50, 0, 41, 0, 41, 0, 48, 0, 41, 0, 40, 0, 40, 0, 47, 0, 43, 0],
    arp: [81, 84, 88, 93, 81, 84, 88, 91, 79, 83, 86, 91, 79, 83, 86, 89, 77, 81, 84, 89, 77, 81, 84, 88, 76, 79, 83, 88, 79, 83, 86, 91],
    kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    hat: [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1],
  },
  boss: {
    bpm: 164,
    leadWave: "square",
    bassWave: "sawtooth",
    lead: [76, 76, 79, 76, 82, 79, 76, 74, 76, 79, 82, 86, 84, 82, 79, 76, 74, 74, 77, 74, 81, 77, 74, 72, 76, 79, 84, 88, 86, 84, 79, 76],
    bass: [40, 40, 47, 40, 40, 40, 47, 43, 38, 38, 45, 38, 38, 38, 45, 41, 36, 36, 43, 36, 36, 36, 43, 40, 40, 40, 47, 47, 43, 43, 40, 38],
    arp: [88, 91, 94, 91, 88, 86, 88, 91, 86, 89, 93, 89, 86, 84, 86, 89, 84, 88, 91, 88, 84, 81, 84, 88, 88, 91, 96, 91, 88, 86, 88, 94],
    kick: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0],
    hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
};

export class AudioBus {
  private ctx: AudioContext | null = null;
  muted = false;
  musicMuted = false;
  sfxMuted = false;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private track: MusicTrack = "off";
  private step = 0;
  private nextTime = 0;
  private musicTimer: number | null = null;

  constructor() {
    const saved = loadAudio();
    this.musicMuted = saved.musicMuted;
    this.sfxMuted = saved.sfxMuted;
    this.muted = this.musicMuted && this.sfxMuted;
  }

  unlock(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxMuted ? 0 : 0.22;
      this.sfxGain.connect(this.master);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicMuted ? 0 : 0.11;
      this.musicGain.connect(this.master);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.startMusicClock();
  }

  ready(): boolean {
    return this.ctx !== null && this.ctx.state === "running";
  }

  setMuted(muted: boolean): void {
    this.setMusicMuted(muted);
    this.setSfxMuted(muted);
  }

  toggleMute(): boolean {
    const next = !(this.musicMuted && this.sfxMuted);
    this.setMuted(next);
    return this.muted;
  }

  setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.muted = this.musicMuted && this.sfxMuted;
    if (this.musicGain) this.musicGain.gain.value = muted ? 0 : 0.11;
    saveAudio(this);
  }

  setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    this.muted = this.musicMuted && this.sfxMuted;
    if (this.sfxGain) this.sfxGain.gain.value = muted ? 0 : 0.22;
    saveAudio(this);
  }

  toggleMusic(): boolean {
    this.setMusicMuted(!this.musicMuted);
    return this.musicMuted;
  }

  toggleSfx(): boolean {
    this.setSfxMuted(!this.sfxMuted);
    return this.sfxMuted;
  }

  setTrack(track: MusicTrack): void {
    if (this.track === track) return;
    this.track = track;
    this.step = 0;
    if (this.ctx) this.nextTime = this.ctx.currentTime + 0.04;
  }

  currentTrack(): MusicTrack {
    return this.track;
  }

  updateMusic(): void {
    if (!this.ctx || !this.musicGain || this.track === "off") return;
    const def = TRACKS[this.track];
    const stepDur = 60 / def.bpm / 2;
    if (this.nextTime < this.ctx.currentTime - 0.2) this.nextTime = this.ctx.currentTime + 0.02;
    while (this.nextTime < this.ctx.currentTime + 0.18) {
      this.scheduleStep(def, this.step, this.nextTime, stepDur);
      this.nextTime += stepDur;
      this.step = (this.step + 1) % def.lead.length;
    }
  }

  private startMusicClock(): void {
    if (this.musicTimer != null) return;
    this.musicTimer = window.setInterval(() => this.updateMusic(), 40);
  }

  private scheduleStep(def: TrackDef, step: number, time: number, dur: number): void {
    if (!this.ctx || !this.musicGain || this.musicMuted) return;
    const lead = def.lead[step];
    const bass = def.bass[step];
    const arp = def.arp[step];
    if (lead) this.musicTone(midi(lead), dur * 0.92, def.leadWave, 0.18, time);
    if (bass) {
      this.musicTone(midi(bass), dur * 0.95, def.bassWave, 0.22, time);
      if (def.bassWave === "sawtooth") this.musicTone(midi(bass + 7), dur * 0.7, "square", 0.08, time);
    }
    if (arp) this.musicTone(midi(arp), dur * 0.45, "triangle", 0.08, time);
    if (def.kick[step]) this.musicTone(70, 0.09, "sine", 0.28, time, -30);
    if (def.hat[step]) this.musicNoise(0.035, 0.05, time);
  }

  private musicTone(freq: number, dur: number, type: Wave, gain: number, time: number, slide = 0): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(gain, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private musicNoise(dur: number, gain: number, time: number): void {
    if (!this.ctx || !this.musicGain) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 4000;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    src.start(time);
  }

  private tone(
    freq: number,
    dur: number,
    type: Wave,
    gain = 0.5,
    slide = 0,
    delay = 0,
  ): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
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
    g.connect(this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, gain = 0.3, hp = 800): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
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
    g.connect(this.sfxGain);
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
    this.tone(92, 0.55, "square", 0.34, -18);
    this.tone(97, 0.55, "square", 0.28, -12);
    this.tone(70, 0.4, "sawtooth", 0.18, -8, 0.08);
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

  heal(): void {
    this.tone(523, 0.08, "triangle", 0.2);
    this.tone(784, 0.12, "triangle", 0.18, 0, 0.07);
  }
}

function midi(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

function loadAudio(): AudioSave {
  try {
    const raw = localStorage.getItem(AUDIO_KEY);
    if (!raw) return { musicMuted: false, sfxMuted: false };
    const parsed = JSON.parse(raw) as Partial<AudioSave>;
    return { musicMuted: Boolean(parsed.musicMuted), sfxMuted: Boolean(parsed.sfxMuted) };
  } catch {
    return { musicMuted: false, sfxMuted: false };
  }
}

function saveAudio(audio: AudioBus): void {
  const data: AudioSave = { musicMuted: audio.musicMuted, sfxMuted: audio.sfxMuted };
  localStorage.setItem(AUDIO_KEY, JSON.stringify(data));
}
