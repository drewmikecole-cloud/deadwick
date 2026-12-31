// A quiet 48-second cue. Sustained partials wrap in phase, and every bell dies away before the loop.
export function buildScore(context) {
  const seconds = 48, rate = 22050, tau = 2 * Math.PI;
  const buffer = context.createBuffer(1, rate * seconds, rate), wave = buffer.getChannelData(0);
  const drones = [
    [41.21, .18, 1, 0], [55, .071, 2, 1.2], [61.74, .052, 1, 2.4],
    [82.61, .047, 3, .5], [123.52, .019, 2, 2.7], [164.36, .011, 4, 1.9],
  ];
  for (const [pitch, volume, swells, phase] of drones) {
    const carrier = tau * Math.round(pitch * seconds) / wave.length, tremolo = tau * swells / wave.length;
    for (let i = 0; i < wave.length; i++) wave[i] += volume * (0.67 + .33 * Math.sin(i * tremolo + phase)) * Math.sin(i * carrier + phase);
  }
  const bells = [[3.4, 164.81], [8.1, 155.56], [16.6, 233.08], [22.7, 130.81], [29.4, 146.83], [33.3, 138.59], [40.2, 123.47]];
  for (const [start, pitch] of bells) {
    const first = Math.round(start * rate);
    for (let i = 0; i < 6 * rate; i++) {
      const t = i / rate, shape = Math.sin(Math.PI * t / 6) * Math.exp(-t * .64);
      wave[first + i] += shape * (.13 * Math.sin(tau * pitch * t) + .037 * Math.sin(tau * pitch * 1.502 * t) + .018 * Math.sin(tau * pitch * 2.37 * t));
    }
  }
  return buffer;
}
