// Every sound is made here on the spot; there are no sound files.
import { buildScore } from './score.js';
import { zombieVoice } from './zombie-voice.js';
let ac = null, out = null, noise = null, muted = false; try { muted = localStorage.getItem('deadwick.muted') === '1'; } catch { /* no storage */ }
const now = () => ac.currentTime;
export function wake() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(c); c.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; wind(); }
  if (ac.state === 'suspended') ac.resume();
}
export const isMuted = () => muted;
export function mute(on) { muted = on; try { localStorage.setItem('deadwick.muted', on ? '1' : '0'); } catch { /* no storage */ } if (out) out.gain.setTargetAtTime(on ? 0 : .8, now(), .05); }
export const rest = (on) => { if (ac) on ? ac.suspend() : ac.resume(); };
let scoreBuffer = null, scoreVoice = null;
export function score(enabled) {
  if (!ac || enabled === Boolean(scoreVoice)) return;
  const t = now();
  if (!enabled) {
    scoreVoice.gain.gain.setTargetAtTime(0, t, .16);
    scoreVoice.source.stop(t + .85);
    scoreVoice = null;
    return;
  }
  if (muted || ac.state !== 'running') return;
  const source = ac.createBufferSource(), gain = ac.createGain();
  scoreBuffer ??= buildScore(ac);
  source.buffer = scoreBuffer;
  source.loop = true;
  gain.gain.value = 0;
  source.connect(gain).connect(out);
  source.onended = () => { source.disconnect(); gain.disconnect(); };
  gain.gain.setTargetAtTime(.23, t, 1.1);
  source.start(t);
  scoreVoice = { source, gain };
}
function to(pan) { if (!pan || !ac.createStereoPanner) return out; const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(out); return p; }
function hiss(len, vol, type, f0, f1, { pan = 0, at = 0, q = .8 } = {}) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = now() + at; s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(to(pan)); s.start(t, Math.random()); s.stop(t + len + .02); }
function tone(type, f0, f1, len, vol, { pan = 0, at = 0, attack = .003, low = 0 } = {}) { const o = ac.createOscillator(), g = ac.createGain(), t = now() + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + len); let n = o; if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; n = o.connect(f); } n.connect(g).connect(to(pan)); o.start(t); o.stop(t + len + .02); }
function wind() { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), a = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 1.4; g.gain.value = .05; l.frequency.value = .09; a.gain.value = 170; l.connect(a).connect(f.frequency); s.connect(f).connect(g).connect(out); s.start(); l.start(); }
const voices = [
  { pitch: 70, duration: 1.58, syllables: 1.33, seed: 1591 },
  { pitch: 86, duration: 1.3, syllables: 2.16, seed: 4387 },
  { pitch: 61, duration: 1.94, syllables: 1.78, seed: 7131 },
  { pitch: 48, duration: 2.1, syllables: 1.53, seed: 5543 },
  { pitch: 55, duration: 1.72, syllables: 2.3, seed: 9173 },
];
const growls = [];
function growl(pan, volume, deep, delay = 0) {
  const index = deep ? 3 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * 3);
  const source = ac.createBufferSource(), gain = ac.createGain(), output = to(pan);
  source.buffer = growls[index] ??= zombieVoice(ac, voices[index]);
  source.playbackRate.value = .92 + Math.random() * .17;
  gain.gain.value = Math.max(0, volume) * .72;
  source.connect(gain).connect(output);
  source.onended = () => {
    source.disconnect(); gain.disconnect();
    if (output !== out) output.disconnect();
  };
  source.start(now() + delay);
}
const sounds = {
  splash() { hiss(.55, .38, 'lowpass', 2500, 300); hiss(.24, .15, 'bandpass', 1100, 450, { at: .13 }); },
  train() { hiss(2.7, .16, 'lowpass', 450, 175); for (let i = 0; i < 7; i++) hiss(.12, .14, 'bandpass', 920, 370, { at: i * .27 }); },
  brake() { hiss(.85, .42, 'bandpass', 2900, 310, { q: 4 }); tone('triangle', 150, 38, .57, .25); },
  pistol() { hiss(.16, .75, 'lowpass', 5200, 300); tone('triangle', 190, 45, .13, .7); hiss(.5, .1, 'bandpass', 900, 200, { at: .03 }); },
  shotgun() { hiss(.34, 1.1, 'lowpass', 4200, 140); tone('triangle', 130, 30, .28, 1); hiss(.9, .16, 'bandpass', 600, 120, { at: .05 }); hiss(.05, .3, 'highpass', 2200, 1500, { at: .36 }); hiss(.05, .35, 'highpass', 1800, 2600, { at: .52 }); },
  rifle() { hiss(.12, .6, 'lowpass', 6400, 500); tone('square', 150, 50, .08, .3, { low: 900 }); hiss(.35, .07, 'bandpass', 1100, 250, { at: .02 }); },
  carbine() { hiss(.13, .65, 'lowpass', 5800, 420); tone('square', 165, 48, .09, .32, { low: 900 }); hiss(.4, .08, 'bandpass', 1000, 230, { at: .02 }); },
  hunting() { hiss(.3, 1, 'lowpass', 5200, 160); tone('triangle', 150, 32, .25, .9); hiss(1.2, .16, 'bandpass', 700, 130, { at: .06 }); hiss(.05, .3, 'highpass', 2200, 1500, { at: .5 }); hiss(.05, .3, 'highpass', 1700, 2300, { at: .68 }); },
  crash() { hiss(.4, .9, 'lowpass', 1800, 120); tone('triangle', 90, 34, .3, .7); for (const at of [.05, .14, .25]) hiss(.07, .3, 'bandpass', 2600, 1200, { at, q: 4 }); },
  start() { for (const at of [0, .16, .32]) tone('sawtooth', 70, 90, .13, .22, { at, low: 500 }); tone('sawtooth', 60, 120, .5, .3, { at: .5, low: 700 }); },
  gas() { for (const at of [0, .3, .6, .9]) hiss(.28, .26, 'bandpass', 500, 800, { at, q: 3 }); },
  swing() { hiss(.17, .26, 'bandpass', 500, 1900, { q: 1.4 }); },
  crossbow() { hiss(.07, .4, 'bandpass', 1700, 500, { q: 2 }); tone('triangle', 240, 90, .14, .4); hiss(.2, .08, 'highpass', 2600, 1500, { at: .03 }); },
  safe() { for (const at of [0, .1, .2, .3]) tone('square', 1250, 1250, .04, .07, { at, low: 3000 }); hiss(.12, .4, 'lowpass', 900, 200, { at: .5 }); tone('triangle', 110, 60, .25, .35, { at: .5 }); },
  radio() { hiss(.5, .22, 'bandpass', 1800, 900, { q: 3 }); for (const at of [.1, .24, .38]) tone('square', 880, 880, .07, .07, { at, low: 2400 }); hiss(.8, .1, 'bandpass', 1200, 1500, { at: .5, q: 4 }); },
  dig() { hiss(.16, .4, 'bandpass', 900, 300, { q: 1.2 }); hiss(.22, .22, 'lowpass', 700, 200, { at: .2 }); },
  build() { for (const at of [0, .13]) { hiss(.05, .4, 'bandpass', 1500, 700, { at, q: 2 }); tone('triangle', 190, 120, .07, .3, { at }); } },
  thud(pan) { hiss(.1, .4, 'lowpass', 500, 120, { pan }); tone('sine', 95, 50, .12, .4, { pan }); },
  break() { hiss(.35, .7, 'lowpass', 2400, 200); for (const at of [.04, .12, .2]) hiss(.06, .35, 'bandpass', 1300, 500, { at, q: 2 }); },
  empty() { hiss(.03, .3, 'highpass', 3000, 2600); },
  reload() { hiss(.05, .28, 'highpass', 1700, 2300, { at: .12 }); hiss(.06, .32, 'bandpass', 1300, 900, { at: .55, q: 2 }); hiss(.04, .36, 'highpass', 2500, 1900, { at: .85 }); },
  hit(pan) { hiss(.09, .4, 'lowpass', 1500, 250, { pan }); tone('sine', 170, 70, .08, .25, { pan }); },
  glass() { hiss(.24, .42, 'highpass', 4900, 2300); hiss(.17, .23, 'bandpass', 3100, 1900, { at: .08 }); },
  head(pan) { hiss(.16, .6, 'lowpass', 2600, 200, { pan }); tone('sine', 320, 60, .12, .4, { pan }); },
  moan(pan, vol, deep) { growl(pan, vol, deep); },
  hurt() { hiss(.2, .6, 'lowpass', 900, 120); tone('sawtooth', 150, 80, .22, .28, { low: 700 }); },
  step() { hiss(.07, .09, 'lowpass', 500 + Math.random() * 300, 160); },
  buy() { tone('square', 660, 660, .08, .12, { low: 2500 }); tone('square', 990, 990, .16, .12, { at: .08, low: 2500 }); },
  no() { tone('square', 160, 120, .18, .18, { low: 900 }); },
  take() { tone('sine', 520, 1040, .2, .25); },
  alarm() { for (const at of [0, .55, 1.1]) { tone('sawtooth', 330, 520, .42, .2, { at, attack: .05, low: 1300 }); tone('sawtooth', 332, 524, .42, .12, { at, attack: .05, low: 1300 }); } },
  herd(pan) { for (let i = 0; i < 5; i++) growl(pan + (i % 2 ? -.16 : .13), .33, i % 3 === 0, i * .19 + Math.random() * .15); },
  wave() { for (const [f, a] of [[98, 0], [147, .02], [233, .05]]) tone('sawtooth', f, f * .97, 2.6, .16, { at: a, attack: .12, low: 700 }); tone('sine', 55, 48, 2.8, .5, { attack: .05 }); },
  over() { for (const [f, a] of [[220, 0], [196, .45], [147, .95]]) tone('sawtooth', f, f * .96, 1.5, .18, { at: a, attack: .06, low: 800 }); },
  heart() { tone('sine', 62, 40, .13, .5); tone('sine', 55, 36, .15, .4, { at: .2 }); },
};
let motor = null;
/** The engine of the car you drive, louder and higher the faster it goes; null turns it off. */
export function engine(speed) {
  if (!ac) return;
  if (speed === null || muted) { if (motor) { const { a, b, g } = motor; g.gain.setTargetAtTime(0, now(), .08); a.stop(now() + .4); b.stop(now() + .4); motor = null; } return; }
  if (!motor) { const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g); g.connect(out); a.start(); b.start(); motor = { a, b, f, g }; }
  const v = Math.abs(speed), gear = v < 5 ? v / 5 : v < 10 ? .45 + (v - 5) / 9 : .5 + (v - 10) / 14, note = 38 + gear * 52;
  motor.a.frequency.setTargetAtTime(note, now(), .06); motor.b.frequency.setTargetAtTime(note * .5, now(), .06); motor.f.frequency.setTargetAtTime(320 + v * 34, now(), .1); motor.g.gain.setTargetAtTime(.1 + v * .006, now(), .1);
}
export const play = (name, ...a) => { if (ac && !muted && ac.state === 'running') sounds[name](...a); };
