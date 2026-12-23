/** Turns a pitch into one instruction. All the rules that keep strings from snapping are here. */
import { centsFrom, STRING_IDS, STRINGS, type StringId } from './strings';

export type Tool = 'fine' | 'peg';
export type Turn = 'tighter' | 'looser';

export type Advice =
  | { kind: 'in-tune' }
  | { kind: 'turn'; tool: Tool; turn: Turn }
  /** Probably an octave misheard, so the reading cannot be trusted. */
  | { kind: 'play-again' }
  | { kind: 'other-string'; heard: StringId }
  /** Too far out for a child, or for us, to give a turning instruction. */
  | { kind: 'get-help' };

export interface AdviceContext {
  hasFineTuner: boolean;
  /** Being in tune already widens the band a little, so the screen does not flicker. */
  wasInTune: boolean;
}

const IN_TUNE = 5;
const STILL_IN_TUNE = 8;
const FINE_TUNER_REACH = 50;
export const FURTHEST_TURN = 350;
const SAME_NOTE = 100;
const MISHEARD_RATIOS = [1 / 3, 1 / 2, 2, 3];

export function advise(id: StringId, hz: number, context: AdviceContext): Advice {
  const target = STRINGS[id].hz;
  const cents = centsFrom(hz, target);
  const distance = Math.abs(cents);

  if (distance <= (context.wasInTune ? STILL_IN_TUNE : IN_TUNE)) return { kind: 'in-tune' };
  if (distance <= FURTHEST_TURN) {
    const tool = context.hasFineTuner && distance <= FINE_TUNER_REACH ? 'fine' : 'peg';
    return { kind: 'turn', tool, turn: cents < 0 ? 'tighter' : 'looser' };
  }

  const near = (note: number) => Math.abs(centsFrom(hz, note)) <= SAME_NOTE;
  if (MISHEARD_RATIOS.some((ratio) => near(target * ratio))) return { kind: 'play-again' };
  const heard = STRING_IDS.find((other) => near(STRINGS[other].hz));
  return heard ? { kind: 'other-string', heard } : { kind: 'get-help' };
}
