// K-Office Survival v2.0 — Procedural Web Audio Engine (Zero External Dependencies)
// Tactile UI clicks, Balatro-style escalating combo chimes, KRW cash register, market ticks, dramatic events, and toggleable Lo-Fi Rhodes BGM.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmOn = false;
    this.bgmTimer = null;
    this.chordStep = 0;
    try {
      const saved = localStorage.getItem('koffice_v2_audio');
      if (saved) {
        const cfg = JSON.parse(saved);
        this.muted = !!cfg.muted;
      }
    } catch {}
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.muted) this.stopBgm();
    try { localStorage.setItem('koffice_v2_audio', JSON.stringify({ muted: this.muted })); } catch {}
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.click();
    return this.muted;
  }

  _tone(freq, dur, type = 'triangle', gainPeak = 0.12, delay = 0, slideTo = null) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Crisp mechanical keyboard tap
  click() {
    this._tone(680, 0.045, 'triangle', 0.08, 0, 320);
  }

  // Chunky arcade button press (low thump + crisp click) for main action cards
  punch() {
    this._tone(120, 0.07, 'sine', 0.22, 0, 68);
    this._tone(760, 0.035, 'triangle', 0.1, 0, 420);
  }

  // Tab switch subtle whoosh-pop
  tab() {
    this._tone(420, 0.055, 'sine', 0.07, 0, 620);
  }

  // Cash gain / payday / trade profit
  coin(big = false) {
    this._tone(987.77, 0.09, 'sine', 0.11, 0);
    this._tone(1318.51, big ? 0.24 : 0.14, 'triangle', 0.13, 0.06);
    if (big) this._tone(1975.53, 0.30, 'sine', 0.10, 0.13);
  }

  // Expense / loss / negative alert
  loss() {
    this._tone(240, 0.12, 'sawtooth', 0.07, 0, 155);
    this._tone(165, 0.18, 'triangle', 0.08, 0.08, 110);
  }

  // Balatro-style escalating perk synergy trigger (step = 0, 1, 2, 3...)
  comboTrigger(step = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    const base = scale[Math.min(step, scale.length - 1)];
    this._tone(base, 0.14, 'triangle', 0.14, 0, base * 1.03);
    this._tone(base * 1.5, 0.18, 'sine', 0.08, 0.03);
  }

  // Promotion / Housing Tier Upgrade / Relic Draft Fanfare
  levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.22, 'triangle', 0.12, i * 0.075));
  }

  // Dramatic Story Arc Event / Tax Audit / Crisis
  alert() {
    this._tone(330, 0.14, 'sawtooth', 0.09, 0, 311);
    this._tone(293.66, 0.26, 'sawtooth', 0.09, 0.14, 220);
  }

  // Ending unlocked triumphant chord
  ending(positive = true) {
    const chord = positive ? [261.63, 329.63, 392.0, 523.25, 659.25] : [220, 261.63, 311.13, 392.0];
    chord.forEach((n, i) => this._tone(n, 0.55, 'triangle', 0.09, i * 0.09));
  }

  // Subtle chill Neo-Seoul Lo-Fi Rhodes electric piano chord loop (optional toggle)
  toggleBgm() {
    if (this.bgmOn) {
      this.stopBgm();
      return false;
    }
    this.startBgm();
    return true;
  }

  startBgm() {
    if (this.muted || this.bgmOn) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    this.bgmOn = true;
    // Neo-Seoul jazz-lofi progression: Fmaj7 -> Em7 -> Dm7 -> Cmaj7
    const chords = [
      [174.61, 220.00, 261.63, 329.63],
      [164.81, 196.00, 246.94, 293.66],
      [146.83, 174.61, 220.00, 261.63],
      [130.81, 164.81, 196.00, 246.94]
    ];
    const playBar = () => {
      if (!this.bgmOn || this.muted) return;
      const notes = chords[this.chordStep % chords.length];
      notes.forEach((f, idx) => this._tone(f, 2.2, 'sine', 0.022, idx * 0.06));
      this.chordStep++;
    };
    playBar();
    this.bgmTimer = setInterval(playBar, 2600);
  }

  stopBgm() {
    this.bgmOn = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sfx = new SoundEngine();
