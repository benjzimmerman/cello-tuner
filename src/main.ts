import './style.css';
import { Coach } from './coach';
import { listen } from './microphone';
import { loadMissingFineTuners, saveMissingFineTuners } from './settings';
import { createView, type Listening } from './view';
import { keepAwake } from './wake-lock';

const coach = new Coach();
const missing = loadMissingFineTuners();
for (const id of missing) coach.setFineTuner(id, false);

let listening: Listening = { on: false, problem: null };
let starting = false;
let stopListening = () => {};

const view = createView(
  {
    onSelect(id) {
      coach.select(id);
      render();
    },
    onAction() {
      if (!listening.on) void start();
      else if (coach.state.advice?.kind === 'stuck') coach.select(coach.state.selected);
      else {
        stopListening();
        listening = { on: false, problem: null };
      }
      render();
    },
    onFineTuner(id, present) {
      if (present) missing.delete(id);
      else missing.add(id);
      coach.setFineTuner(id, present);
      saveMissingFineTuners(missing);
    },
  },
  missing,
);

const render = () => view.render(coach.state, listening);

async function start(): Promise<void> {
  if (starting) return;
  starting = true;
  let failed = false;
  let letSleep = () => {};
  let stop = () => {};
  try {
    stop = await listen({
      onPitch(hz, now) {
        coach.hear(hz, now);
        render();
      },
      onProblem(problem) {
        failed = true;
        letSleep();
        listening = { on: false, problem };
        render();
      },
    });
  } catch {
    failed = true;
    listening = { on: false, problem: 'interrupted' };
    render();
  } finally {
    starting = false;
  }
  if (failed) return;
  letSleep = keepAwake();
  stopListening = () => {
    stop();
    letSleep();
  };
  coach.select(coach.state.selected);
  listening = { on: true };
  render();
}

render();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
