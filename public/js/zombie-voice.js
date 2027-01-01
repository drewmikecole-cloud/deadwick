// Render short voiced breaths through moving throat and mouth resonances.
export function zombieVoice(context, { pitch, duration, syllables, seed }) {
  const rate = 22050, tau = 2 * Math.PI;
  const buffer = context.createBuffer(1, Math.round(rate * duration), rate), output = buffer.getChannelData(0);
  let state = seed, phase = 0, jitter = 1, coloredAir = 0, voicedLevel = 1;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2147483648 - 1;
  };
  const formants = [
    { center: 435, sweep: 210, width: 125, volume: .65 },
    { center: 1020, sweep: 620, width: 190, volume: .39 },
    { center: 2130, sweep: 370, width: 380, volume: .24 },
  ].map((band) => ({ ...band, a: 0, b: 0, gain: 0, last: 0, before: 0 }));

  for (let i = 0; i < output.length; i++) {
    const time = i / rate, progress = time / duration;
    const breath = random();
    coloredAir += (breath - coloredAir) * .16;
    const pulse = time * syllables / duration;
    const opening = Math.max(0, Math.sin(Math.PI * (pulse % 1))) ** 1.7;
    const attack = Math.min(1, time / .094), release = Math.min(1, (duration - time) / .21);
    const rattle = .67 + .33 * Math.sin(tau * 17 * time + 1.8 * Math.sin(time * 12));
    phase += pitch * (1.095 - progress * .25 + Math.sin(tau * 3.5 * time) * .075) * jitter / rate;
    if (phase >= 1) {
      phase -= 1;
      jitter = 1 + random() * .21;
      voicedLevel = .72 + random() * .28;
    }
    const fold = phase < .54 ? Math.sin((phase / .54) * Math.PI * 1.55) : 0;
    const air = (breath - coloredAir * .78) * (.29 - opening * .12);
    const source = fold * voicedLevel * (.69 + opening * .31) * rattle + air;
    let voice = source * .048;
    for (const band of formants) {
      if ((i & 31) === 0) {
        const damping = Math.exp(-Math.PI * band.width / rate);
        band.a = 2 * damping * Math.cos(tau * (band.center + band.sweep * opening) / rate);
        band.b = damping * damping;
        band.gain = (1 - damping) * .85;
      }
      const value = band.gain * source + band.a * band.last - band.b * band.before;
      band.before = band.last;
      band.last = value;
      voice += value * band.volume;
    }
    const throat = Math.tanh((voice + air * .42) * 2.1);
    output[i] = throat * attack * release * (.16 + opening * .5);
  }
  return buffer;
}
