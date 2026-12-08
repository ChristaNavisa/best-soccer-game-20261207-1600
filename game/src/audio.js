// Senja Cup — every sound the game makes, synthesized live with WebAudio.
// One job: bleeps and crowd noise. No audio files, no network.

let ctx = null;
let crowdGain = null;
let crowdOn = false;

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

// Call from the first key or click so the browser allows sound.
export function unlockAudio() {
  const c = audio();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function blip(freq, seconds, type, volume, slideTo) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

export function playKick() {
  blip(150, 0.09, 'triangle', 0.25, 70);
}

export function playPass() {
  blip(320, 0.07, 'sine', 0.16, 210);
}

export function playWhistle(long) {
  blip(2350, long ? 0.7 : 0.28, 'square', 0.07);
  setTimeout(() => blip(2350, long ? 0.5 : 0.2, 'square', 0.06), long ? 750 : 300);
}

export function playSave() {
  blip(520, 0.12, 'sawtooth', 0.12, 180);
}

// A goal: a rising horn plus a swell of crowd noise.
export function playGoal() {
  blip(196, 0.9, 'sawtooth', 0.16, 392);
  blip(294, 0.9, 'sawtooth', 0.1, 440);
  startCrowd();
  setTimeout(stopCrowd, 2600);
}

function startCrowd() {
  const c = audio();
  if (!c || crowdOn) return;
  crowdOn = true;
  const len = c.sampleRate * 2;
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.6;
  crowdGain = c.createGain();
  crowdGain.gain.setValueAtTime(0.0001, c.currentTime);
  crowdGain.gain.exponentialRampToValueAtTime(0.22, c.currentTime + 0.25);
  src.connect(filter).connect(crowdGain).connect(c.destination);
  src.start();
  src.stop(c.currentTime + 2.8);
  setTimeout(() => { crowdOn = false; }, 2800);
}

function stopCrowd() {
  if (!crowdGain || !ctx) return;
  crowdGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
}
