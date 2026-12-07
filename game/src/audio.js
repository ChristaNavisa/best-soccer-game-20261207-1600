// Senja Cup — synthesized sounds: no audio files, everything is WebAudio.
// One clear job: the whistle, the kick, the pass and the crowd's roar.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.cheerNodes = null;
  }

  unlock() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (e) {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, gain, when) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(gain || 0.12, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain, filterFreq) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 900;
    filter.Q.value = 0.7;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain || 0.2, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.ctx.destination);
    src.start(t0);
  }

  whistle(blasts) {
    for (let i = 0; i < blasts; i++) {
      this.tone(2350, 0.28, 'square', 0.05, i * 0.4);
      this.tone(2480, 0.28, 'square', 0.04, i * 0.4);
    }
  }

  kick(power) {
    this.noise(0.09, 0.22 * (power || 0.6), 320);
    this.tone(110, 0.1, 'sine', 0.18 * (power || 0.6));
  }

  pass() {
    this.noise(0.07, 0.12, 700);
  }

  throughBall() {
    this.noise(0.12, 0.16, 1100);
    this.tone(660, 0.09, 'triangle', 0.06, 0.05);
  }

  cheerStart() {
    this.noise(2.2, 0.3, 750);
    this.noise(1.4, 0.18, 1400);
  }

  goalHorn() {
    this.tone(220, 0.5, 'sawtooth', 0.09);
    this.tone(277, 0.5, 'sawtooth', 0.09, 0.02);
    this.tone(330, 0.55, 'sawtooth', 0.08, 0.05);
  }
}
