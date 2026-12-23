import { describe, expect, it } from 'vitest';
import { advise } from '../../src/guidance';
import { STRING_IDS, STRINGS } from '../../src/strings';

const at = (id: 'C' | 'G' | 'D' | 'A', cents: number) => STRINGS[id].hz * 2 ** (cents / 1200);
const normal = { hasFineTuner: true, wasInTune: false };

describe('advise', () => {
  for (const id of STRING_IDS) {
    it(`${id}: right tuner and direction at each distance`, () => {
      expect(advise(id, at(id, 0), normal)).toEqual({ kind: 'in-tune' });
      expect(advise(id, at(id, -4), normal)).toEqual({ kind: 'in-tune' });
      expect(advise(id, at(id, -20), normal)).toEqual({
        kind: 'turn',
        tool: 'fine',
        turn: 'tighter',
      });
      expect(advise(id, at(id, 20), normal)).toEqual({
        kind: 'turn',
        tool: 'fine',
        turn: 'looser',
      });
      expect(advise(id, at(id, -120), normal)).toEqual({
        kind: 'turn',
        tool: 'peg',
        turn: 'tighter',
      });
      expect(advise(id, at(id, 120), normal)).toEqual({
        kind: 'turn',
        tool: 'peg',
        turn: 'looser',
      });
    });

    it(`${id}: uses the peg when the string has no fine tuner`, () => {
      expect(advise(id, at(id, -20), { ...normal, hasFineTuner: false })).toEqual({
        kind: 'turn',
        tool: 'peg',
        turn: 'tighter',
      });
    });

    it(`${id}: octave mistakes never become a turn`, () => {
      for (const ratio of [0.5, 2, 3, 1 / 3]) {
        for (const drift of [-90, 0, 90]) {
          expect(advise(id, at(id, drift) * ratio, normal)).toEqual({ kind: 'play-again' });
        }
      }
    });

    it(`${id}: no turn is ever advised beyond 350 cents`, () => {
      for (let cents = -2400; cents <= 2400; cents += 10) {
        const { kind } = advise(id, at(id, cents), normal);
        if (Math.abs(cents) > 350)
          expect(['play-again', 'other-string', 'get-help']).toContain(kind);
      }
    });
  }

  it('asks about another string only when the sound is close to it', () => {
    expect(advise('D', at('G', 30), normal)).toEqual({ kind: 'other-string', heard: 'G' });
    expect(advise('A', at('A', -400), normal)).toEqual({ kind: 'get-help' });
    expect(advise('A', at('A', -349), normal)).toMatchObject({ kind: 'turn', tool: 'peg' });
  });

  it('stays in tune until the pitch drifts past 8 cents', () => {
    expect(advise('G', at('G', 7), { ...normal, wasInTune: true })).toEqual({ kind: 'in-tune' });
    expect(advise('G', at('G', 9), { ...normal, wasInTune: true })).toMatchObject({ kind: 'turn' });
    expect(advise('G', at('G', 7), normal)).toMatchObject({ kind: 'turn' });
  });
});
