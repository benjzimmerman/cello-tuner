/** Draws the current state. Holds no tuning logic. */
import type { CoachState } from './coach';
import type { MicrophoneProblem } from './microphone';
import { picture } from './picture';
import { STRING_IDS, STRINGS, type StringId } from './strings';
import { ASKING, type Message, messageFor, placeFrom, problemMessage } from './words';

export type Listening =
  { on: true } | { on: false; asking?: boolean; problem?: MicrophoneProblem; reason?: string };

export interface ViewEvents {
  onSelect(id: StringId): void;
  onAction(): void;
  onFineTuner(id: StringId, present: boolean): void;
}

const WELCOME: Message = {
  headline: "Let's tune!",
  detail: 'Tap start, and say yes to the microphone. Then pick a string and play it.',
};

const place = placeFrom(
  navigator.userAgent,
  matchMedia('(display-mode: standalone)').matches,
  navigator.maxTouchPoints > 1,
);

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Leaves unchanged words alone, so a screen reader does not say them again. */
const write = (id: string, text: string) => {
  const element = find(id);
  if (element.textContent !== text) element.textContent = text;
};

const writeSteps = (steps: string[]) => {
  const list = find('steps');
  if ([...list.children].map((item) => item.textContent).join() === steps.join()) return;
  list.replaceChildren(
    ...steps.map((step) => {
      const item = document.createElement('li');
      item.textContent = step;
      return item;
    }),
  );
};

export function createView(events: ViewEvents, missingFineTuners: ReadonlySet<StringId>) {
  const action = find<HTMLButtonElement>('action');
  const notes = find<HTMLDialogElement>('notes');
  let drawn = '';

  find('strings').innerHTML = STRING_IDS.map(
    (id) =>
      `<button type="button" data-string="${id}"><b>${id}</b><small>${STRINGS[id].thickness}</small></button>`,
  ).join('');
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-string]')];
  for (const button of buttons) {
    button.addEventListener('click', () => events.onSelect(button.dataset.string as StringId));
  }
  action.addEventListener('click', () => events.onAction());

  find('fine-tuners').innerHTML = STRING_IDS.map(
    (id) =>
      `<label><input type="checkbox" value="${id}" ${missingFineTuners.has(id) ? '' : 'checked'}/> ${id}</label>`,
  ).join('');
  find('fine-tuners').addEventListener('change', (event) => {
    const box = event.target as HTMLInputElement;
    events.onFineTuner(box.value as StringId, box.checked);
  });
  find('open-notes').addEventListener('click', () => notes.showModal?.());
  find('version').textContent = `Version ${__APP_VERSION__}`;

  return {
    render(state: CoachState, listening: Listening): void {
      const advice = listening.on ? state.advice : null;
      const message = listening.on
        ? messageFor(state.selected, advice, state.tuned.size)
        : listening.problem
          ? problemMessage(listening.problem, place)
          : listening.asking
            ? ASKING
            : WELCOME;
      const stuck = advice?.kind === 'stuck';

      // Redrawing only on change keeps screen readers quiet and arrows moving smoothly.
      const next = JSON.stringify([
        state.selected,
        state.live,
        [...state.tuned],
        message,
        listening,
      ]);
      if (next === drawn) return;
      drawn = next;

      document.body.dataset.mood =
        advice?.kind === 'in-tune' ? 'in-tune' : advice?.kind === 'turn' ? advice.turn : 'plain';
      find('picture').innerHTML = picture(state.selected, advice);
      write('status', !listening.on ? '' : state.live ? 'I hear you!' : 'Listening…');
      write('headline', message.headline);
      write('detail', message.detail);
      writeSteps(message.steps ?? []);
      write('hint', message.hint ?? '');
      write('reason', !listening.on && listening.reason ? `Details: ${listening.reason}` : '');
      const asking = !listening.on && listening.asking;
      action.textContent = stuck
        ? 'Try again'
        : asking
          ? 'Start over'
          : listening.on
            ? 'Stop listening'
            : 'Start listening';
      action.className = (listening.on && !stuck) || asking ? 'quiet' : '';

      for (const button of buttons) {
        const id = button.dataset.string as StringId;
        const tuned = state.tuned.has(id);
        button.setAttribute('aria-pressed', String(id === state.selected));
        button.classList.toggle('tuned', tuned);
        button.setAttribute(
          'aria-label',
          `${id} string, ${STRINGS[id].thickness}${tuned ? ', in tune' : ''}`,
        );
      }
    },
  };
}
