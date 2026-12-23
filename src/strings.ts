/** The four cello strings, tuned from A4 = 440 Hz. Everything about the instrument lives here. */
export type StringId = 'C' | 'G' | 'D' | 'A';

export interface CelloString {
  id: StringId;
  hz: number;
  /** Where the peg sits when you look at the front of the cello. */
  peg: { side: 'left' | 'right'; row: 'upper' | 'lower' };
  thickness: string;
}

export const STRINGS: Record<StringId, CelloString> = {
  C: { id: 'C', hz: 65.406, peg: { side: 'left', row: 'lower' }, thickness: 'thickest' },
  G: { id: 'G', hz: 97.999, peg: { side: 'left', row: 'upper' }, thickness: 'thick' },
  D: { id: 'D', hz: 146.832, peg: { side: 'right', row: 'upper' }, thickness: 'thin' },
  A: { id: 'A', hz: 220, peg: { side: 'right', row: 'lower' }, thickness: 'thinnest' },
};

/** Left to right, looking at the front of the cello. */
export const STRING_IDS: readonly StringId[] = ['C', 'G', 'D', 'A'];

/** Distance from target in cents (hundredths of a semitone). Negative is flat. */
export const centsFrom = (hz: number, target: number): number => 1200 * Math.log2(hz / target);
