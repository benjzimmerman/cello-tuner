import { describe, expect, it } from 'vitest';
import type { CoachAdvice } from '../../src/coach';
import { STRING_IDS, STRINGS } from '../../src/strings';
import { messageFor, placeFrom, problemMessage } from '../../src/words';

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

  it('moves on to the next string, until all four are done', () => {
    expect(messageFor('D', { kind: 'in-tune' }, 3).detail).toContain('Pick the next one');
    expect(messageFor('D', { kind: 'in-tune' }, 4).detail).toContain('All four');
  });

  it('has the pegs where a cello has them, seen from the front', () => {
    const place = STRING_IDS.map((id) => `${id} ${STRINGS[id].peg.row} ${STRINGS[id].peg.side}`);
    expect(place).toEqual(['C lower left', 'G upper left', 'D upper right', 'A lower right']);
  });
});

describe('help for a blocked microphone', () => {
  const IPHONE =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  const safari = `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`;
  const chrome = `${IPHONE} CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`;

  it('knows where the page is open', () => {
    const mac =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
    expect(placeFrom(safari, false, true)).toBe('safari');
    expect(placeFrom(mac, false, true)).toBe('safari'); // iPad
    expect(placeFrom(mac, false, false)).toBe('other'); // Mac
    expect(placeFrom(safari, true, true)).toBe('home-screen');
    expect(placeFrom(chrome, false, true)).toBe('chrome');
    expect(placeFrom(`${IPHONE} GSA/380.0 Mobile/15E148 Safari/604.1`, false, true)).toBe('other');
    expect(
      placeFrom('Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36', false, false),
    ).toBe('other');
  });

  it('sends each to the right switch', () => {
    const steps = (place: Parameters<typeof problemMessage>[1]) =>
      problemMessage('denied', place).steps?.join(' ');
    expect(steps('safari')).toMatch(/Apps.*then Safari.*Microphone.*Ask.*Start listening/);
    expect(steps('chrome')).toMatch(/Apps.*then Chrome.*Microphone on.*Start listening/);
    expect(steps('home-screen')).toMatch(/^Close this app fully.*Start listening.*Safari/);
  });
});
