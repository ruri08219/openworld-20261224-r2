// audio.js — tiny WebAudio synth: chimes, a quest fanfare and an engine hum.
// No audio files; every sound is made from oscillators on first input.

let ctx = null;
let engine = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
}

function tone(freq, at, dur, type, gain) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.02);
}

export function playPickup() { tone(880, 0, 0.14, 'sine', 0.16); tone(1318, 0.09, 0.2, 'sine', 0.14); }
export function playCoin() { tone(1568, 0, 0.1, 'triangle', 0.12); tone(2093, 0.07, 0.16, 'triangle', 0.1); }
export function playDiscover() { tone(659, 0, 0.18, 'sine', 0.14); tone(988, 0.12, 0.26, 'sine', 0.14); }
export function playQuestDone() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.16));
}
export function playHonk() { tone(392, 0, 0.22, 'square', 0.06); tone(494, 0, 0.22, 'square', 0.05); }
export function playDoor() { tone(220, 0, 0.09, 'square', 0.08); tone(165, 0.08, 0.12, 'square', 0.08); }

export function setEngine(on, speedRatio) {
  if (!ctx) return;
  if (on && !engine) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    amp.gain.value = 0.018;
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    engine = { osc, amp };
  }
  if (engine) {
    engine.osc.frequency.value = 52 + speedRatio * 95;
    engine.amp.gain.value = on ? 0.016 + speedRatio * 0.02 : 0;
    if (!on) { try { engine.osc.stop(ctx.currentTime + 0.1); } catch (e) { /* already stopped */ } engine = null; }
  }
}
