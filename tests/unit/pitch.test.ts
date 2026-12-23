import { describe, expect, it } from 'vitest';
import { advise } from '../../src/guidance';
import { detectPitch } from '../../src/pitch';
import { centsFrom, STRING_IDS, STRINGS } from '../../src/strings';
import { CELLO, mix, random, tone, WEAK_FUNDAMENTAL } from './tones';

describe('detectPitch', () => {
  for (const id of STRING_IDS) {
    for (const offset of [-300, -60, 0, 60, 300]) {
      const hz = STRINGS[id].hz * 2 ** (offset / 1200);
      for (const [name, harmonics] of [
        ['full', CELLO],
        ['weak fundamental', WEAK_FUNDAMENTAL],
      ] as const) {
        for (const rate of [44100, 48000]) {
          it(`${id} ${offset} cents, ${name}, ${rate} Hz: within 2 cents at 20 dB SNR`, () => {
            const found = detectPitch(tone(hz, { harmonics, rate, snr: 20 }), rate);
            expect(found).not.toBeNull();
            expect(Math.abs(centsFrom(found ?? 0, hz))).toBeLessThan(2);
          });
        }
      }
    }

    it(`${id}: within 2 cents, or silent, in heavy room noise (10 dB SNR)`, () => {
      let heard = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const found = detectPitch(tone(STRINGS[id].hz, { snr: 10, seed }), 48000);
        if (found === null) continue;
        heard++;
        expect(Math.abs(centsFrom(found, STRINGS[id].hz))).toBeLessThan(2);
      }
      expect(heard).toBeGreaterThan(15);
    });

    it(`${id}: a neighbour ringing at 30% never leads to a wrong turn`, () => {
      for (const other of STRING_IDS.filter((s) => s !== id)) {
        for (let seed = 1; seed <= 5; seed++) {
          const mixed = mix(
            tone(STRINGS[id].hz, { seed }),
            tone(STRINGS[other].hz * 2 ** (((seed - 3) * 30) / 1200), { seed: seed + 50 }),
            0.3,
          );
          const found = detectPitch(mixed, 48000);
          if (found === null || Math.abs(centsFrom(found, STRINGS[id].hz)) < 10) continue;
          // A misheard octave is acceptable, because the advice for it is "play again".
          const advice = advise(id, found, { hasFineTuner: true, wasInTune: false });
          expect(advice.kind).toBe('play-again');
        }
      }
    });
  }

  it('never hears a high note as a cello string', () => {
    for (let hz = 300; hz <= 900; hz += 10) {
      for (const harmonics of [CELLO, [1]]) {
        const found = detectPitch(tone(hz, { harmonics }), 48000);
        if (found !== null) expect(Math.abs(centsFrom(found, hz))).toBeLessThan(10);
      }
    }
  });

  it('is silent for silence, very quiet sound and noise', () => {
    expect(detectPitch(new Float32Array(8192), 48000)).toBeNull();
    expect(detectPitch(tone(220, { amplitude: 0.0005 }), 48000)).toBeNull();
    const next = random(3);
    const noise = new Float32Array(8192).map(() => (next() - 0.5) * 0.4);
    expect(detectPitch(noise, 48000)).toBeNull();
  });
});
