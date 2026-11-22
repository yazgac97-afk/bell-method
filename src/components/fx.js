// Small game effects: synthesized sounds (no audio files) and confetti.
import { getState } from '../store.js';

let ctx = null;
function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
const soundOn = () => { const s = getState(); return !s.settings || s.settings.sound !== false; };
function tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
export function sfx(kind) {
  if (!soundOn()) return;
  try {
    if (kind === 'ok') { tone(880, 0.09, 'triangle', 0.06); tone(1320, 0.08, 'triangle', 0.04, 0.05); }
    else if (kind === 'bad') { tone(180, 0.18, 'sawtooth', 0.05); }
    else if (kind === 'tap') { tone(600, 0.04, 'sine', 0.03); }
    else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.09)); }
    else if (kind === 'star') { tone(1568, 0.12, 'sine', 0.05); }
    else if (kind === 'fanfare') { [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'square', 0.035, i * 0.11)); }
  } catch (e) {}
}

export function confetti(n = 90) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { const st = JSON.parse(localStorage.getItem('bell-method-v1') || '{}'); if (st.settings && st.settings.gamify && st.settings.gamify.confetti === false) return; } catch (e) { /* ignore */ }
  const c = document.createElement('canvas');
  c.className = 'confetti';
  const W = (c.width = innerWidth * devicePixelRatio), H = (c.height = innerHeight * devicePixelRatio);
  document.body.appendChild(c);
  const g = c.getContext('2d');
  const cols = ['#d1a85e', '#f0cf8e', '#5cc2b4', '#6fcf8f', '#e27171', '#ffffff'];
  const ps = Array.from({ length: n }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 22 * devicePixelRatio,
    vy: (-Math.random() * 20 - 8) * devicePixelRatio, r: (4 + Math.random() * 5) * devicePixelRatio, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4,
    c: cols[(Math.random() * cols.length) | 0],
  }));
  let f = 0;
  const step = () => {
    g.clearRect(0, 0, W, H);
    ps.forEach((p) => { p.vy += 0.9 * devicePixelRatio; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.a += p.va;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - f / 85); g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore(); });
    if (++f < 90) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}
