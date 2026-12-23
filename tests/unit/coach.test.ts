import { beforeEach, describe, expect, it } from 'vitest';
import { Coach } from '../../src/coach';
import { STRINGS, type StringId } from '../../src/strings';

const FRAME = 66;
let now = 0;
let coach: Coach;

const pitch = (id: StringId, cents: number) => STRINGS[id].hz * 2 ** (cents / 1200);
const hear = (hz: number | null, ms: number) => {
  for (const end = now + ms; now < end; now += FRAME) coach.hear(hz, now);
};
const play = (id: StringId, cents: number) => {
  hear(pitch(id, cents), 1000);
  hear(null, 600);
};

beforeEach(() => {
  now = 0;
  coach = new Coach();
  coach.select('D');
});

describe('Coach', () => {
  it('waits for a steady note before giving advice', () => {
    expect(coach.state.advice).toBeNull();
    hear(pitch('D', -30), 130);
    expect(coach.state.advice).toBeNull();
    hear(pitch('D', -30), 800);
    expect(coach.state).toMatchObject({ live: true, advice: { tool: 'fine', turn: 'tighter' } });
  });

  it('ignores a wobbling pitch such as talking', () => {
    for (let i = 0; i < 40; i++, now += FRAME) coach.hear(150 + 25 * Math.sin(i), now);
    expect(coach.state.advice).toBeNull();
  });

  it('keeps the instruction, marked as not live, after the sound stops', () => {
    play('D', -30);
    hear(null, 10000);
    expect(coach.state).toMatchObject({ live: false, advice: { kind: 'turn', turn: 'tighter' } });
  });

  it('follows the pitch across the target', () => {
    play('D', -30);
    play('D', 30);
    expect(coach.state.advice).toMatchObject({ turn: 'looser' });
  });

  it('calls a string in tune only after it holds', () => {
    hear(pitch('D', -30), 1000);
    hear(pitch('D', 0), 300);
    expect(coach.state.advice?.kind).not.toBe('in-tune');
    hear(pitch('D', 0), 1200);
    expect(coach.state.advice?.kind).toBe('in-tune');
    expect(coach.state.tuned).toEqual(new Set(['D']));
  });

  it('never leaves a turn up while the pitch races past the target', () => {
    for (const speed of [50, 100, 150, 300]) {
      coach.select('D');
      hear(null, 600);
      hear(pitch('D', -150), 1000);
      expect(coach.state.advice).toMatchObject({ turn: 'tighter' });
      for (let cents = -150; cents < 600; cents += (speed * FRAME) / 1000) {
        hear(pitch('D', cents), FRAME);
        if (cents > 40) expect(coach.state.advice).not.toMatchObject({ turn: 'tighter' });
      }
    }
  });

  it('drops the turn at once when short plucks are in tune, then ticks the string', () => {
    play('D', -30);
    hear(pitch('D', 0), 700);
    hear(null, 600);
    expect(coach.state.advice?.kind).toBe('hold');
    for (let i = 0; i < 4; i++) {
      hear(pitch('D', 0), 700);
      hear(null, 600);
    }
    expect(coach.state.advice?.kind).toBe('in-tune');
  });

  it('accepts a nearly perfect string played with a wobbly bow', () => {
    for (let i = 0; i < 90; i++) hear(pitch('D', -3 + 4 * Math.sin(i / 4)), FRAME);
    expect(coach.state.advice?.kind).toBe('in-tune');
  });

  it('says stop for quick plucks that run together', () => {
    for (let i = 0; i < 12; i++) {
      hear(pitch('D', -150), 1000);
      hear(null, 200);
    }
    expect(coach.state.advice).toEqual({ kind: 'stuck' });
  });

  it('un-ticks a string that has slipped', () => {
    play('D', 0);
    play('D', -30);
    expect(coach.state.tuned.size).toBe(0);
  });

  it('starts clean when another string is chosen', () => {
    play('D', -30);
    coach.select('A');
    expect(coach.state).toMatchObject({ selected: 'A', advice: null, live: false });
  });

  it('says stop when three more plays bring no progress', () => {
    play('D', -150);
    play('D', -150);
    play('D', -151);
    expect(coach.state.advice?.kind).toBe('turn');
    play('D', -149);
    expect(coach.state.advice).toEqual({ kind: 'stuck' });
  });

  it('says stop when the string gets worse', () => {
    for (const cents of [-150, -170, -190, -210]) play('D', cents);
    expect(coach.state.advice).toEqual({ kind: 'stuck' });
  });

  it('says stop during one long bow with no progress', () => {
    hear(pitch('D', -150), 25000);
    expect(coach.state.advice).toEqual({ kind: 'stuck' });
  });

  it('does not say stop while the string improves', () => {
    for (const cents of [-200, -180, -160, -140, -120, -90, -60, -40, -30, -20, -12]) {
      play('D', cents);
      expect(coach.state.advice?.kind).toBe('turn');
    }
  });

  it('leaves the stop message on real progress, or on try again', () => {
    for (let i = 0; i < 4; i++) play('D', -150);
    play('D', -100);
    expect(coach.state.advice).toMatchObject({ kind: 'turn' });
    for (let i = 0; i < 4; i++) play('D', -100);
    expect(coach.state.advice?.kind).toBe('stuck');
    coach.select('D');
    expect(coach.state.advice).toBeNull();
  });

  it('uses the peg for a string without a fine tuner', () => {
    coach.setFineTuner('D', false);
    play('D', -20);
    expect(coach.state.advice).toMatchObject({ tool: 'peg' });
  });
});
