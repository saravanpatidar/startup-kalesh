/**
 * All audio is synthesised with the Web Audio API: original by construction,
 * no downloads, no licences.
 */
import { onSfx, type Sfx } from '../utils/bus';
import { useSettings } from '../store/settingsStore';

let ctx: AudioContext | null = null;
let sfxBus: GainNode;
let musicBus: GainNode;
let noise: AudioBuffer;
let musicTimer = 0;
let step = 0;
let nextNote = 0;

let ducked = false;
/** Turn the music down while someone is talking. */
export function duckMusic(on: boolean) {
  ducked = on;
  applyVolume();
}

function applyVolume() {
  if (!ctx) return;
  const s = useSettings.getState();
  sfxBus.gain.value = s.muted ? 0 : s.sfxVolume;
  musicBus.gain.value = s.muted ? 0 : s.musicVolume * (ducked ? 0.12 : 0.5);
}

/** Browsers only allow audio after a user gesture; call this from one. */
export function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext();
    sfxBus = ctx.createGain();
    musicBus = ctx.createGain();
    sfxBus.connect(ctx.destination);
    musicBus.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    applyVolume();
    useSettings.subscribe(applyVolume);
    onSfx(play);
  }
  void ctx.resume();
}

function tone(freq: number, at: number, dur: number, type: OscillatorType = 'square', vol = 0.2, slideTo?: number, bus = sfxBus) {
  const t = ctx!.currentTime + at;
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function hiss(at: number, dur: number, freq: number, vol: number, bus = sfxBus) {
  const t = ctx!.currentTime + at;
  const src = ctx!.createBufferSource();
  const f = ctx!.createBiquadFilter();
  const g = ctx!.createGain();
  src.buffer = noise;
  f.type = 'bandpass';
  f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t);
  src.stop(t + dur);
}

const SOUNDS: Record<Sfx, () => void> = {
  click: () => { hiss(0, 0.03, 3000, 0.5); tone(700, 0, 0.04, 'triangle', 0.15); },
  type: () => hiss(0, 0.035, 1800 + Math.random() * 1800, 0.45),
  notify: () => { tone(880, 0, 0.12, 'sine', 0.25); tone(1320, 0.1, 0.18, 'sine', 0.2); },
  ring: () => [0, 0.6].forEach((d) => [0, 0.08, 0.16, 0.24].forEach((e) => { tone(988, d + e, 0.07, 'sine', 0.25); tone(784, d + e + 0.04, 0.05, 'sine', 0.2); })),
  alarm: () => [0, 0.5, 1, 1.5].forEach((d) => { tone(620, d, 0.25, 'sawtooth', 0.16, 980); tone(980, d + 0.25, 0.22, 'sawtooth', 0.16, 620); }),
  coffee: () => { hiss(0, 0.9, 600, 0.5); tone(90, 0, 0.7, 'sawtooth', 0.1, 110); tone(1046, 0.9, 0.2, 'sine', 0.2); },
  victory: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, i === 6 ? 0.6 : 0.16, 'square', 0.14)),
  gameover: () => [440, 392, 349, 262, 196].forEach((f, i) => tone(f, i * 0.22, 0.35, 'triangle', 0.3)),
  success: () => [659, 880, 1175].forEach((f, i) => tone(f, i * 0.07, 0.14, 'triangle', 0.25)),
  // sad trombone: wah, wah, waaah
  fail: () => { tone(233, 0, 0.22, 'sawtooth', 0.16, 220); tone(208, 0.24, 0.22, 'sawtooth', 0.16, 196); tone(185, 0.48, 0.7, 'sawtooth', 0.18, 110); },
  collect: () => { tone(740, 0, 0.08, 'square', 0.12); tone(1480, 0.07, 0.14, 'square', 0.1); },
  stress: () => tone(180, 0, 0.18, 'square', 0.14, 120),
  energy: () => tone(400, 0, 0.25, 'sine', 0.2, 900),
  glitch: () => [0, 0.09, 0.16, 0.3, 0.36].forEach((d, i) => { hiss(d, 0.06, 500 + i * 900, 0.6); tone(120 + i * 210, d, 0.05, 'square', 0.12); }),
};

function play(s: Sfx) {
  if (ctx?.state === 'running') SOUNDS[s]();
}

/** A small original chiptune loop; `intensity` (0..1) speeds it up. */
const BASS = [110, 110, 131, 110, 147, 147, 131, 98];
const LEAD = [440, 0, 523, 587, 0, 523, 440, 0, 659, 587, 0, 523, 440, 392, 0, 0];

export function startMusic(intensity: () => number) {
  stopMusic();
  if (!ctx) return;
  nextNote = ctx.currentTime;
  step = 0;
  musicTimer = window.setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    const len = 0.22 - intensity() * 0.06;
    if (nextNote < ctx.currentTime) nextNote = ctx.currentTime;
    while (nextNote < ctx.currentTime + 0.2) {
      const at = nextNote - ctx.currentTime;
      if (step % 2 === 0) tone(BASS[(step / 2) % BASS.length], at, len * 1.6, 'triangle', 0.35, undefined, musicBus);
      else hiss(at, 0.03, 8000, 0.2, musicBus);
      const note = LEAD[step % LEAD.length];
      if (note && Math.floor(step / 32) % 2 === 1) tone(note, at, len * 0.8, 'square', 0.07, undefined, musicBus);
      nextNote += len;
      step++;
    }
  }, 60);
}

export function stopMusic() {
  clearInterval(musicTimer);
}
