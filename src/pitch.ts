/**
 * Pitch detection with YIN (de Cheveigné & Kawahara, 2002). It finds the repeat length of the
 * wave rather than its strongest frequency, so it still works when a phone microphone
 * barely hears the lowest harmonic of the C string.
 */
const MIN_HZ = 40;
/** Five semitones above the A string is past anything we would act on, and below its octave. */
const MAX_HZ = 300;
/** How different one repeat may be from the next: 0 is a perfect tone, 1 is noise. */
const MAX_APERIODICITY = 0.15;
/** Quieter than this (RMS) is treated as silence. */
const MIN_LEVEL = 0.003;
/** Noise above this hides the note; the strings' useful harmonics are below it. */
const LOW_PASS_HZ = 1000;

export function detectPitch(input: Float32Array, sampleRate: number): number | null {
  const samples = lowPass(input, sampleRate);
  if (level(samples) < MIN_LEVEL) return null;

  const minLag = Math.floor(sampleRate / MAX_HZ);
  const maxLag = Math.ceil(sampleRate / MIN_HZ);
  const window = samples.length - maxLag;
  if (window < maxLag) return null;

  // Difference from a delayed copy, normalised by the running mean so lag 0 cannot win.
  const difference = new Float32Array(maxLag + 1);
  difference[0] = 1;
  let total = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < window; i++) {
      const d = (samples[i] as number) - (samples[i + lag] as number);
      sum += d * d;
    }
    total += sum;
    difference[lag] = total === 0 ? 1 : (sum * lag) / total;
  }

  // The first dip under the threshold is the true period; later dips are its multiples.
  const at = (lag: number) => difference[lag] as number;
  let lag = minLag;
  while (lag < maxLag && at(lag) >= MAX_APERIODICITY) lag++;
  while (lag + 1 < maxLag && at(lag + 1) < at(lag)) lag++;
  if (lag >= maxLag - 1) return null;

  // A parabola through the dip gives a period finer than one sample.
  const [before, here, after] = [at(lag - 1), at(lag), at(lag + 1)];
  const curve = before - 2 * here + after;
  const shift = curve > 0 ? (before - after) / (2 * curve) : 0;
  return sampleRate / (lag + shift);
}

const level = (samples: Float32Array): number =>
  Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);

/** Two one-pole filters. Phase shift does not matter: it leaves the repeat length alone. */
function lowPass(input: Float32Array, sampleRate: number): Float32Array {
  const k = 1 - Math.exp((-2 * Math.PI * LOW_PASS_HZ) / sampleRate);
  const out = new Float32Array(input.length);
  let a = input[0] ?? 0;
  let b = a;
  for (let i = 0; i < input.length; i++) {
    a += k * ((input[i] as number) - a);
    b += k * (a - b);
    out[i] = b;
  }
  return out;
}
