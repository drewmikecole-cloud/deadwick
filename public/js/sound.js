// Every sound is made here on the spot; there are no sound files.
let ac = null, out = null, noise = null, muted = false; try { muted = localStorage.getItem('deadwick.muted') === '1'; } catch { /* no storage */ }
const now = () => ac.currentTime;
export function wake() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(c); c.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; wind(); }
  if (ac.state === 'suspended') ac.resume();
}
export const isMuted = () => muted;
export function mute(on) { muted = on; try { localStorage.setItem('deadwick.muted', on ? '1' : '0'); } catch { /* no storage */ } if (out) out.gain.setTargetAtTime(on ? 0 : .8, now(), .05); }
export const rest = (on) => { if (ac) on ? ac.suspend() : ac.resume(); };
function to(pan) { if (!pan || !ac.createStereoPanner) return out; const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(out); return p; }
function hiss(len, vol, type, f0, f1, { pan = 0, at = 0, q = .8 } = {}) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = now() + at; s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(to(pan)); s.start(t, Math.random()); s.stop(t + len + .02); }
function tone(type, f0, f1, len, vol, { pan = 0, at = 0, attack = .003, low = 0 } = {}) { const o = ac.createOscillator(), g = ac.createGain(), t = now() + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + len); let n = o; if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; n = o.connect(f); } n.connect(g).connect(to(pan)); o.start(t); o.stop(t + len + .02); }
function wind() { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), a = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 1.4; g.gain.value = .05; l.frequency.value = .09; a.gain.value = 170; l.connect(a).connect(f.frequency); s.connect(f).connect(g).connect(out); s.start(); l.start(); }
const sounds = {
  train() { hiss(2.7, .16, 'lowpass', 450, 175); for (let i = 0; i < 7; i++) hiss(.12, .14, 'bandpass', 920, 370, { at: i * .27 }); },
  brake() { hiss(.85, .42, 'bandpass', 2900, 310, { q: 4 }); tone('triangle', 150, 38, .57, .25); },
  pistol() { hiss(.16, .75, 'lowpass', 5200, 300); tone('triangle', 190, 45, .13, .7); hiss(.5, .1, 'bandpass', 900, 200, { at: .03 }); },
  shotgun() { hiss(.34, 1.1, 'lowpass', 4200, 140); tone('triangle', 130, 30, .28, 1); hiss(.9, .16, 'bandpass', 600, 120, { at: .05 }); hiss(.05, .3, 'highpass', 2200, 1500, { at: .36 }); hiss(.05, .35, 'highpass', 1800, 2600, { at: .52 }); },
  rifle() { hiss(.12, .6, 'lowpass', 6400, 500); tone('square', 150, 50, .08, .3, { low: 900 }); hiss(.35, .07, 'bandpass', 1100, 250, { at: .02 }); },
  empty() { hiss(.03, .3, 'highpass', 3000, 2600); },
  reload() { hiss(.05, .28, 'highpass', 1700, 2300, { at: .12 }); hiss(.06, .32, 'bandpass', 1300, 900, { at: .55, q: 2 }); hiss(.04, .36, 'highpass', 2500, 1900, { at: .85 }); },
  hit(pan) { hiss(.09, .4, 'lowpass', 1500, 250, { pan }); tone('sine', 170, 70, .08, .25, { pan }); },
  head(pan) { hiss(.16, .6, 'lowpass', 2600, 200, { pan }); tone('sine', 320, 60, .12, .4, { pan }); },
  moan(pan, vol, deep) { const f = (deep ? 48 : 82) + Math.random() * 26, len = .9 + Math.random() * .9; for (const [k, v] of [[1, .3], [1.51, .13]]) { const o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(), t = now(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * k, t); o.frequency.linearRampToValueAtTime(f * k * (1.15 + Math.random() * .3), t + len * .4); o.frequency.linearRampToValueAtTime(f * k * .75, t + len); b.type = 'bandpass'; b.Q.value = 3; b.frequency.setValueAtTime(330, t); b.frequency.linearRampToValueAtTime(640, t + len * .4); b.frequency.linearRampToValueAtTime(260, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * vol * 2.6, t + .18); g.gain.linearRampToValueAtTime(.0001, t + len); o.connect(b).connect(g).connect(to(pan)); o.start(t); o.stop(t + len); } hiss(len * .8, .05 * vol, 'bandpass', 700, 400, { pan }); },
  hurt() { hiss(.2, .6, 'lowpass', 900, 120); tone('sawtooth', 150, 80, .22, .28, { low: 700 }); },
  step() { hiss(.07, .09, 'lowpass', 500 + Math.random() * 300, 160); },
  buy() { tone('square', 660, 660, .08, .12, { low: 2500 }); tone('square', 990, 990, .16, .12, { at: .08, low: 2500 }); },
  no() { tone('square', 160, 120, .18, .18, { low: 900 }); },
  take() { tone('sine', 520, 1040, .2, .25); },
  wave() { for (const [f, a] of [[98, 0], [147, .02], [233, .05]]) tone('sawtooth', f, f * .97, 2.6, .16, { at: a, attack: .12, low: 700 }); tone('sine', 55, 48, 2.8, .5, { attack: .05 }); },
  over() { for (const [f, a] of [[220, 0], [196, .45], [147, .95]]) tone('sawtooth', f, f * .96, 1.5, .18, { at: a, attack: .06, low: 800 }); },
  heart() { tone('sine', 62, 40, .13, .5); tone('sine', 55, 36, .15, .4, { at: .2 }); },
};
export const play = (name, ...a) => { if (ac && !muted && ac.state === 'running') sounds[name](...a); };
