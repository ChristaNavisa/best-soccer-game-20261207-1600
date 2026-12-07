// Senja Cup r3 — synthesized sounds. WebAudio only, no audio files.
// Every sound is built from oscillators and filtered noise at play time,
// so the game ships no media and loads nothing over the network.

let ctx = null;
let crowdGain = null;
let crowdSrc = null;

function ensure() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // A quiet bed of crowd noise that swells on goals.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    crowdSrc = ctx.createBufferSource();
    crowdSrc.buffer = buf;
    crowdSrc.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.015;
    crowdSrc.connect(filter).connect(crowdGain).connect(ctx.destination);
    crowdSrc.start();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const c = ensure();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  osc.connect(g).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + dur + 0.02);
}

function noiseBurst(dur, vol, freq) {
  const c = ensure();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq || 1200;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(filter).connect(g).connect(c.destination);
  src.start();
}

export const audio = {
  unlock() {
    ensure();
  },
  kick(power) {
    noiseBurst(0.09, 0.25 + 0.3 * (power || 0.5), 900);
    tone(150, 0.1, 'triangle', 0.2, 70);
  },
  pass() {
    tone(420, 0.07, 'sine', 0.12, 300);
  },
  whistle(long) {
    const c = ensure();
    if (!c) return;
    const times = long ? [0, 0.28, 0.56] : [0];
    times.forEach((t) => {
      setTimeout(() => tone(2350, 0.22, 'square', 0.07), t * 1000);
    });
  },
  post() {
    // A metallic clang when the ball kisses the woodwork.
    tone(1180, 0.35, 'triangle', 0.22, 1120);
    tone(1760, 0.22, 'sine', 0.12, 1700);
    noiseBurst(0.06, 0.18, 3200);
  },
  goalCheer() {
    if (crowdGain && ctx) {
      crowdGain.gain.cancelScheduledValues(ctx.currentTime);
      crowdGain.gain.setValueAtTime(0.16, ctx.currentTime);
      crowdGain.gain.exponentialRampToValueAtTime(0.02, ctx.currentTime + 3.2);
    }
    noiseBurst(0.9, 0.3, 900);
    tone(523, 0.5, 'sine', 0.1, 784);
  },
  save() {
    noiseBurst(0.16, 0.22, 700);
    tone(300, 0.12, 'triangle', 0.14, 180);
  },
  nearMiss() {
    tone(660, 0.12, 'sine', 0.08, 520);
  },
  ui() {
    tone(880, 0.05, 'sine', 0.07);
  },
};
