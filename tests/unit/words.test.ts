import { describe, expect, it } from 'vitest';
import type { CoachAdvice } from '../../src/coach';
import { STRING_IDS, STRINGS } from '../../src/strings';
import { messageFor } from '../../src/words';

const text = (id: 'C' | 'G' | 'D' | 'A', advice: CoachAdvice) => {
  const { headline, detail } = messageFor(id, advice);
  return `${headline} ${detail}`;
};

describe('instructions', () => {
  it.each(STRING_IDS)('%s: right to tighten and left to loosen a fine tuner', (id) => {
    expect(text(id, { kind: 'turn', tool: 'fine', turn: 'tighter' })).toMatch(
      new RegExp(`^Tighter .*${id} screw right`),
    );
    expect(text(id, { kind: 'turn', tool: 'fine', turn: 'looser' })).toMatch(
      new RegExp(`^Looser .*${id} screw left`),
    );
  });

  it.each(STRING_IDS)('%s: pegs roll up to tighten, down to loosen, with a grown-up', (id) => {
    expect(text(id, { kind: 'turn', tool: 'peg', turn: 'tighter' })).toMatch(
      new RegExp(`^Tighter Grown-up job.*${id} peg up, toward`),
    );
    expect(text(id, { kind: 'turn', tool: 'peg', turn: 'looser' })).toMatch(
      new RegExp(`^Looser Grown-up job.*${id} peg down, away`),
    );
  });

  it('sends her to the next string, until all four are done', () => {
    expect(messageFor('D', { kind: 'in-tune' }, 3).detail).toContain('Pick the next one');
    expect(messageFor('D', { kind: 'in-tune' }, 4).detail).toContain('All four');
  });

  it('has the pegs where a cello has them, seen from the front', () => {
    const place = STRING_IDS.map((id) => `${id} ${STRINGS[id].peg.row} ${STRINGS[id].peg.side}`);
    expect(place).toEqual(['C lower left', 'G upper left', 'D upper right', 'A lower right']);
  });
});
