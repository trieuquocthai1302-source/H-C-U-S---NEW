let ctx = null;
export let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function ensureAudio() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) ctx = new C();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function vibrate(pattern = 25) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {}
}

export function tone(freq, dur = 0.12, type = 'sine', gain = 0.08, endF = null) {
  if (muted || !ctx) return;
  const now = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  if (endF !== null) o.frequency.exponentialRampToValueAtTime(Math.max(25, endF), now + dur);
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g);
  g.connect(ctx.destination);
  o.start(now);
  o.stop(now + dur + 0.02);
}

export function splash(pwr = 1) {
  if (muted || !ctx) return;
  const now = ctx.currentTime;
  const dur = 0.24 + pwr * 0.1;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.34));
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(780, now);
  f.frequency.exponentialRampToValueAtTime(190, now + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.14 * Math.min(1.4, pwr), now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  s.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  s.start(now);
}
