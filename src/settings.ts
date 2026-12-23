/** Remembers which strings have no fine tuner. Works without storage; it just forgets. */
import { STRING_IDS, type StringId } from './strings';

const KEY = 'cello-tuner.missing-fine-tuners';

export function loadMissingFineTuners(): Set<StringId> {
  try {
    const saved = localStorage.getItem(KEY) ?? '';
    return new Set(STRING_IDS.filter((id) => saved.includes(id)));
  } catch {
    return new Set();
  }
}

export function saveMissingFineTuners(missing: ReadonlySet<StringId>): void {
  try {
    localStorage.setItem(KEY, [...missing].join(''));
  } catch {
    // Private browsing: keep it for this visit only.
  }
}
