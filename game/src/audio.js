// Procedural sound, no files: ice rumble, granite clack, meltwater
// splash, crowd swell. Everything is synthesised with WebAudio.
let ctx = null, muted = false, rumble = null;

function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function noise(c) {
  const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
export function toggleMute() {
  muted = !muted;
  if (rumble) rumble.gain.value = 0;
  return muted;
}
export function startRumble() {
  const c = ensure(); if (!c || muted || rumble) return;
  const src = c.createBufferSource(); src.buffer = noise(c); src.loop = true;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
  const g = c.createGain(); g.gain.value = 0.05;
  src.connect(f).connect(g).connect(c.destination); src.start();
  rumble = { src, gain: g };
}
export function setRumble(level, sweeping) {
  if (rumble && !muted) rumble.gain.value = Math.min(0.14, level * 0.12 + (sweeping ? 0.05 : 0));
}
export function stopRumble() {
  if (rumble) { try { rumble.src.stop(); } catch { /* already stopped */ } rumble = null; }
}
export function clack(strength = 0.5) {
  const c = ensure(); if (!c || muted) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(1900, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(700, c.currentTime + 0.07);
  g.gain.setValueAtTime(0.22 * strength + 0.03, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.12);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.13);
}
// A stone going under: noise burst sinking in pitch.
export function splash() {
  const c = ensure(); if (!c || muted) return;
  const src = c.createBufferSource(); src.buffer = noise(c);
  const f = c.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(1400, c.currentTime);
  f.frequency.exponentialRampToValueAtTime(220, c.currentTime + 0.55);
  const g = c.createGain();
  g.gain.setValueAtTime(0.001, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.2, c.currentTime + 0.06);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.7);
  src.connect(f).connect(g).connect(c.destination); src.start(); src.stop(c.currentTime + 0.75);
}
export function cheer(big = false) {
  const c = ensure(); if (!c || muted) return;
  const src = c.createBufferSource(); src.buffer = noise(c);
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6;
  const g = c.createGain();
  g.gain.setValueAtTime(0.001, c.currentTime);
  g.gain.exponentialRampToValueAtTime(big ? 0.16 : 0.07, c.currentTime + 0.25);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.4);
  src.connect(f).connect(g).connect(c.destination); src.start(); src.stop(c.currentTime + 1.5);
}
