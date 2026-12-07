// Senja Cup: sound, synthesized live — no audio files, no network.
// One job: whistle, kick, cheer and horn from plain oscillators and noise.

export function makeAudio() {
  return {
    context: null,
    muted: false,
    cheerLevel: 0,
  };
}

function ensureContext(audio) {
  if (!audio.context) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio.context = new Ctor();
  }
  if (audio.context.state === 'suspended') void audio.context.resume();
  return audio.context;
}

export function unlockAudio(audio) {
  ensureContext(audio);
}

function tone(audio, frequency, seconds, type, gainValue, when = 0) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  const t0 = ctx.currentTime + when;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(audio, seconds, gainValue, filterFrequency) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.muted) return;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFrequency;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

export function playKick(audio) {
  tone(audio, 140, 0.12, 'sine', 0.5);
  tone(audio, 70, 0.16, 'sine', 0.4, 0.01);
}

export function playWhistle(audio, blasts = 1) {
  for (let i = 0; i < blasts; i += 1) {
    tone(audio, 2350, 0.28, 'square', 0.12, i * 0.34);
    tone(audio, 2450, 0.28, 'square', 0.08, i * 0.34);
  }
}

export function playGoalCheer(audio) {
  noiseBurst(audio, 1.6, 0.5, 900);
  tone(audio, 523, 0.5, 'triangle', 0.2, 0.05);
  tone(audio, 659, 0.5, 'triangle', 0.2, 0.12);
  tone(audio, 784, 0.7, 'triangle', 0.22, 0.2);
}

export function playCrowdBed(audio, level) {
  // A soft crowd wash that follows the excitement; called once a second.
  if (level < 0.5) return;
  noiseBurst(audio, 0.9, 0.1 * level, 600);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
