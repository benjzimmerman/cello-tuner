/**
 * Follows a tuning session over time: decides when a note is steady enough to trust,
 * keeps the last instruction on screen while hands are busy, and calls a stop when turning
 * is not helping (often the wrong peg, which is how strings snap).
 */
import { type Advice, advise } from './guidance';
import { centsFrom, STRING_IDS, STRINGS, type StringId } from './strings';

export type CoachAdvice = Advice | { kind: 'stuck' };

export interface CoachState {
  selected: StringId;
  /** Null until the first steady note. */
  advice: CoachAdvice | null;
  /** False when showing the last instruction after the sound has stopped. */
  live: boolean;
  tuned: ReadonlySet<StringId>;
}

/** Readings needed to agree before we trust them. */
const HISTORY = 5;
const STEADY_CENTS = 30;
/** The first readings of a note still contain the pluck, or the silence before it. */
const SKIP_AT_START = 3;
const SILENCE_MS = 250;
const IN_TUNE_HOLD_MS = 500;
const LONG_BOW_MS = 5000;
const TRIES_WITHOUT_PROGRESS = 3;
const PEG_PROGRESS = 5;
const FINE_PROGRESS = 3;

export class Coach {
  private selected: StringId = 'A';
  private advice: CoachAdvice | null = null;
  private live = false;
  private readonly tuned = new Set<StringId>();
  private readonly fineTuners = new Set<StringId>(STRING_IDS);

  private history: number[] = [];
  private skip = SKIP_AT_START;
  private lastHeard = Number.NEGATIVE_INFINITY;
  private inTuneSince: number | null = null;

  /** Closest distance so far, in cents, and plays since it last improved. */
  private best: number | null = null;
  private tries = 0;
  private tryStarted: number | null = null;

  get state(): CoachState {
    const { selected, advice, live } = this;
    return { selected, advice, live, tuned: new Set(this.tuned) };
  }

  select(id: StringId): void {
    this.selected = id;
    this.advice = null;
    this.endNote();
    this.forgetProgress();
  }

  setFineTuner(id: StringId, present: boolean): void {
    if (present) this.fineTuners.add(id);
    else this.fineTuners.delete(id);
  }

  /** Feed one reading: the pitch heard, or null for silence. */
  hear(hz: number | null, now: number): void {
    if (hz === null) {
      if (now - this.lastHeard > SILENCE_MS) this.endNote();
      return;
    }
    this.lastHeard = now;
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    this.history = [...this.history, hz].slice(-HISTORY);
    const sorted = [...this.history].sort((a, b) => a - b);
    const lowest = sorted[0] ?? hz;
    const highest = sorted.at(-1) ?? hz;
    if (sorted.length < HISTORY || centsFrom(highest, lowest) > STEADY_CENTS) return;
    this.settle(sorted[Math.floor(HISTORY / 2)] ?? hz, now);
  }

  private settle(hz: number, now: number): void {
    const id = this.selected;
    const next = advise(id, hz, {
      hasFineTuner: this.fineTuners.has(id),
      wasInTune: this.advice?.kind === 'in-tune',
    });
    this.live = true;

    if (next.kind === 'in-tune') {
      this.inTuneSince ??= now;
      if (now - this.inTuneSince < IN_TUNE_HOLD_MS) return;
      this.tuned.add(id);
      this.advice = next;
      this.forgetProgress();
      return;
    }
    this.inTuneSince = null;

    if (next.kind !== 'turn') {
      this.advice = next;
      return;
    }
    this.tuned.delete(id);
    const distance = Math.abs(centsFrom(hz, STRINGS[id].hz));
    const progress = next.tool === 'peg' ? PEG_PROGRESS : FINE_PROGRESS;
    this.advice = this.isStuck(distance, progress, now) ? { kind: 'stuck' } : next;
  }

  /** Counts a new note, or every few seconds of one long bow, as a try. */
  private isStuck(distance: number, progress: number, now: number): boolean {
    if (this.best === null || distance <= this.best - progress) {
      this.best = distance;
      this.tries = 0;
      this.tryStarted = now;
    } else if (this.tryStarted === null || now - this.tryStarted >= LONG_BOW_MS) {
      this.tries++;
      this.tryStarted = now;
    }
    return this.tries >= TRIES_WITHOUT_PROGRESS;
  }

  private endNote(): void {
    this.history = [];
    this.skip = SKIP_AT_START;
    this.live = false;
    this.inTuneSince = null;
    this.tryStarted = null;
  }

  private forgetProgress(): void {
    this.best = null;
    this.tries = 0;
    this.tryStarted = null;
  }
}
