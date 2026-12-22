// WebAudio sound: engine hum that follows speed, plus one-shot effects.
// No audio files; everything is oscillators and filtered noise.
export class KartAudio {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = "sawtooth"; osc.frequency.value = 60; gain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 700;
    osc.connect(filter).connect(gain).connect(this.master);
    osc.start();
    this.engine = { osc, gain, filter };
  }
  setEngine(speedRatio, drifting, boosting) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    const freq = 55 + speedRatio * 165 + (boosting ? 40 : 0);
    this.engine.osc.frequency.setTargetAtTime(freq, t, 0.06);
    this.engine.filter.frequency.setTargetAtTime(500 + speedRatio * 1400, t, 0.08);
    this.engine.gain.gain.setTargetAtTime(this.muted ? 0 : 0.028 + speedRatio * 0.05, t, 0.09);
    if (drifting && Math.random() < 0.3) this.noise(0.05, 0.015, 2400);
  }
  tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  noise(dur, vol, cutoff) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass"; filter.frequency.value = cutoff;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }
  countdown(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.18, "square", 0.12); }
  pickup() { this.tone(660, 0.12, "sine", 0.14, 990); this.tone(990, 0.16, "sine", 0.12, 1320, 0.09); }
  coin() { this.tone(1320, 0.09, "square", 0.07, 1760); }
  boost() { this.noise(0.45, 0.12, 900); this.tone(220, 0.45, "sawtooth", 0.08, 660); }
  driftReady(tier) { this.tone(520 + tier * 220, 0.14, "triangle", 0.14); }
  spin() { this.tone(700, 0.55, "square", 0.1, 140); this.noise(0.3, 0.08, 1600); }
  shieldPop() { this.tone(980, 0.2, "sine", 0.14, 420); }
  gust() { this.noise(0.8, 0.14, 600); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.32, "triangle", 0.15, null, i * 0.14)); }
  click() { this.tone(760, 0.06, "triangle", 0.08); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
