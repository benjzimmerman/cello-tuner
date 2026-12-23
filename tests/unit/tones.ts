/** Deterministic cello-like test tones. */
export function random(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export interface ToneOptions {
  rate?: number;
  length?: number;
  /** Relative level of harmonics 1, 2, 3... */
  harmonics?: number[];
  amplitude?: number;
  /** White noise, as signal-to-noise ratio in dB. */
  snr?: number;
  seed?: number;
}

export const CELLO = [0.5, 1, 0.7, 0.5, 0.35, 0.2, 0.12];
export const WEAK_FUNDAMENTAL = [0.02, 1, 0.7, 0.5, 0.35, 0.2, 0.12];

export function tone(hz: number, options: ToneOptions = {}): Float32Array {
  const {
    rate = 48000,
    length = 8192,
    harmonics = CELLO,
    amplitude = 0.1,
    snr,
    seed = 1,
  } = options;
  const next = random(seed);
  const phases = harmonics.map(() => next() * 2 * Math.PI);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    let v = 0;
    harmonics.forEach((level, k) => {
      v += level * Math.sin((2 * Math.PI * hz * (k + 1) * i) / rate + (phases[k] ?? 0));
    });
    out[i] = v;
  }
  const power = Math.sqrt(out.reduce((a, v) => a + v * v, 0) / length);
  const noise = snr === undefined ? 0 : 10 ** (-snr / 20);
  for (let i = 0; i < length; i++) {
    const gaussian = Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
    out[i] = amplitude * ((out[i] ?? 0) / power + noise * gaussian);
  }
  return out;
}

export const mix = (a: Float32Array, b: Float32Array, level: number): Float32Array =>
  a.map((v, i) => v + level * (b[i] ?? 0));
