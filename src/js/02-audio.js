/* ---------------- synthesized audio ---------------- */
const AudioEngine = {
  ctx: null, master: null, engineGain: null, osc1: null, osc2: null, filter: null,
  windGain: null, windSource: null, noiseBuffer: null,
  available: true, enabled: true, target: { active: false, ratio: 0, throttle: 0, grounded: true },
  volume: 0.82,

  init() {
    if (this.ctx || !this.available) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.available = false; return; }
    try {
      const ctx = new AC();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this.enabled ? this.volume : 0;
      master.connect(ctx.destination);
      this.master = master;

      // soft noise bed used for wind + impacts
      const len = Math.floor(ctx.sampleRate * 2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;

      // engine: two detuned oscillators through a low-pass filter
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.4;
      const eg = ctx.createGain();
      eg.gain.value = 0;
      filter.connect(eg);
      eg.connect(master);
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 58;
      const g1 = ctx.createGain(); g1.gain.value = 0.55;
      o1.connect(g1); g1.connect(filter);
      const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 116;
      const g2 = ctx.createGain(); g2.gain.value = 0.2;
      o2.connect(g2); g2.connect(filter);
      o1.start(); o2.start();
      this.osc1 = o1; this.osc2 = o2; this.filter = filter; this.engineGain = eg;

      // wind
      const ws = ctx.createBufferSource(); ws.buffer = buf; ws.loop = true;
      const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 560; wf.Q.value = 0.4;
      const wg = ctx.createGain(); wg.gain.value = 0;
      ws.connect(wf); wf.connect(wg); wg.connect(master); ws.start();
      this.windGain = wg; this.windSource = ws;
    } catch (err) { this.available = false; this.ctx = null; }
  },

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (err) { /* ignore */ }
    }
  },

  setEnabled(on) {
    this.enabled = !!on;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.enabled ? this.volume : 0, now, 0.04);
    }
  },

  updateEngine(t) {
    this.target = t;
    if (!this.ctx || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const on = t.active && this.enabled;
    const ratio = clamp(t.ratio || 0, 0, 1.4);
    const thr = clamp(t.throttle || 0, 0, 1);
    // gentle idle throb keeps the engine alive
    const throb = 0.5 + 0.5 * Math.sin(performance.now() * 0.028 + ratio * 6);
    const targetGain = on ? (0.038 + thr * 0.03 + ratio * 0.016) * (0.88 + throb * 0.12) : 0;
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.055);
    const base = 56 + ratio * 128 + thr * 16 + (t.grounded ? 0 : 14);
    this.osc1.frequency.setTargetAtTime(base, now, 0.045);
    this.osc2.frequency.setTargetAtTime(base * 2.01, now, 0.045);
    this.filter.frequency.setTargetAtTime((t.grounded ? 360 : 520) + ratio * 760 + thr * 260, now, 0.06);
    if (this.windGain) {
      const windTarget = this.enabled ? (on ? 0.012 + ratio * 0.06 + (t.grounded ? 0 : 0.015) : 0.008) : 0;
      this.windGain.gain.setTargetAtTime(windTarget, now, 0.08);
    }
  },

  tone(f0, f1, dur, type = 'sine', vol = 0.14, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    try {
      const ctx = this.ctx, t0 = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(20, f0), t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.04);
    } catch (err) { /* ignore */ }
  },

  noise(dur, vol = 0.15, f0 = 800, f1 = 300, type = 'lowpass', q = 0.9, delay = 0) {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    try {
      const ctx = this.ctx, t0 = ctx.currentTime + delay;
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuffer;
      s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t0);
      f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(t0, Math.random() * 1.2); s.stop(t0 + dur + 0.04);
    } catch (err) { /* ignore */ }
  },

  sfx(name) {
    if (!this.ctx || !this.enabled) return;
    switch (name) {
      case 'click':
        this.tone(560, 760, 0.055, 'triangle', 0.09); break;
      case 'back':
        this.tone(440, 300, 0.08, 'triangle', 0.08); break;
      case 'start':
        this.tone(392, 392, 0.12, 'triangle', 0.11);
        this.tone(523, 523, 0.12, 'triangle', 0.11, 0.1);
        this.tone(784, 1046, 0.24, 'triangle', 0.12, 0.2);
        this.noise(0.35, 0.07, 500, 2200, 'bandpass', 0.8, 0.2); break;
      case 'land':
        this.noise(0.2, 0.22, 260, 70, 'lowpass', 0.7);
        this.tone(115, 48, 0.16, 'sine', 0.2); break;
      case 'jump':
        this.noise(0.24, 0.1, 700, 2000, 'bandpass', 0.7);
        this.tone(230, 440, 0.2, 'triangle', 0.07); break;
      case 'flip':
        this.noise(0.3, 0.09, 800, 2600, 'bandpass', 0.8);
        this.tone(659, 659, 0.12, 'triangle', 0.11);
        this.tone(880, 880, 0.12, 'triangle', 0.11, 0.08);
        this.tone(1319, 1319, 0.24, 'triangle', 0.11, 0.16);
        this.tone(1760, 1760, 0.3, 'sine', 0.06, 0.24); break;
      case 'checkpoint':
        this.tone(523, 523, 0.13, 'triangle', 0.11);
        this.tone(659, 659, 0.13, 'triangle', 0.11, 0.09);
        this.tone(784, 1047, 0.26, 'triangle', 0.12, 0.18); break;
      case 'crash':
        this.noise(0.42, 0.3, 520, 80, 'lowpass', 0.7);
        this.tone(190, 48, 0.34, 'sawtooth', 0.11);
        this.tone(90, 55, 0.24, 'sine', 0.18, 0.03); break;
      case 'shatter':
        this.noise(0.32, 0.17, 2400, 4200, 'highpass', 1.1);
        for (let i = 0; i < 5; i++) this.tone(1500 + Math.random() * 1400, 700 + Math.random() * 500, 0.1, 'triangle', 0.055, i * 0.035);
        break;
      case 'creak':
        this.tone(170, 120, 0.2, 'sawtooth', 0.04); break;
      case 'crack':
        this.noise(0.13, 0.16, 1100, 420, 'bandpass', 1.4);
        this.tone(170, 90, 0.1, 'triangle', 0.08); break;
      case 'finish':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, i === 3 ? 0.55 : 0.16, 'triangle', 0.12, i * 0.12));
        this.tone(1319, 1319, 0.5, 'triangle', 0.08, 0.5);
        this.noise(0.7, 0.09, 1500, 5000, 'highpass', 0.7, 0.45); break;
      default: break;
    }
  }
};
AudioEngine.enabled = save.sound;
