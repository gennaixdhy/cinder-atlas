// Synthesized sound for Cinder Atlas: no audio files, everything is WebAudio.
// Short effects for cards and hits, plus a slow plucked tide-and-ember loop.

let context = null;
let master = null;
let musicTimer = null;
let step = 0;
export let muted = false;

const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
const BASS = [110, 87.31, 98, 130.81];

function ensureContext() {
  if (context) return context;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = 0.5;
  master.connect(context.destination);
  return context;
}

function tone(freq, duration, type = 'sine', volume = 0.16, slideTo = null, delay = 0) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  if (ctx.state === 'suspended') ctx.resume();
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noiseBurst(duration, volume, filterFreq) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  if (ctx.state === 'suspended') ctx.resume();
  const frames = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

export function playSfx(name) {
  if (muted) return;
  switch (name) {
    case 'card': tone(520, 0.09, 'triangle', 0.10, 760); break;
    case 'slash': noiseBurst(0.16, 0.22, 2400); tone(180, 0.14, 'sawtooth', 0.07, 70); break;
    case 'block': tone(240, 0.16, 'square', 0.06, 180); tone(480, 0.12, 'sine', 0.08); break;
    case 'hurt': tone(150, 0.22, 'sawtooth', 0.12, 80); noiseBurst(0.12, 0.12, 700); break;
    case 'power': tone(392, 0.28, 'sine', 0.12); tone(587, 0.34, 'sine', 0.10, null, 0.09); break;
    case 'burn': noiseBurst(0.3, 0.14, 900); tone(110, 0.3, 'triangle', 0.08, 60); break;
    case 'debuff': tone(340, 0.3, 'sine', 0.10, 170); break;
    case 'potion': tone(660, 0.12, 'sine', 0.10, 990); tone(990, 0.16, 'sine', 0.08, null, 0.1); break;
    case 'sink': tone(320, 0.5, 'triangle', 0.14, 55); noiseBurst(0.4, 0.16, 500); break;
    case 'turn': tone(440, 0.1, 'triangle', 0.07); break;
    case 'coin': tone(1180, 0.09, 'square', 0.05); tone(1560, 0.14, 'square', 0.045, null, 0.07); break;
    case 'victory':
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.34, 'triangle', 0.12, null, i * 0.13));
      break;
    case 'defeat':
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.4, 'triangle', 0.11, null, i * 0.17));
      break;
    case 'click': tone(700, 0.05, 'triangle', 0.05); break;
    default: break;
  }
}

export function startMusic() {
  const ctx = ensureContext();
  if (!ctx || musicTimer) return;
  const pattern = [0, 2, 4, 7, 4, 2, 5, 4, 0, 2, 4, 7, 6, 4, 2, 1];
  musicTimer = window.setInterval(() => {
    if (muted) return;
    const note = SCALE[pattern[step % pattern.length]];
    tone(note, 0.55, 'triangle', 0.045);
    if (step % 4 === 0) tone(BASS[(step / 4) % BASS.length], 1.4, 'sine', 0.07);
    if (step % 8 === 6) tone(note * 2, 0.4, 'sine', 0.025);
    step += 1;
  }, 340);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
