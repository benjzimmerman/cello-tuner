/** Every word the child reads. Short, one action at a time. */
import type { CoachAdvice } from './coach';
import type { MicrophoneProblem } from './microphone';
import type { StringId } from './strings';

export interface Message {
  headline: string;
  detail: string;
  /** Small print for when the main instruction does not work. */
  hint?: string;
}

export function messageFor(id: StringId, advice: CoachAdvice | null, tuned = 0): Message {
  if (!advice) {
    return {
      headline: `Play your ${id} string`,
      detail: 'One long, slow bow. Or pluck it a few times.',
      hint: 'Rest a finger lightly on the other strings to keep them quiet.',
    };
  }
  switch (advice.kind) {
    case 'in-tune':
      return {
        headline: 'In tune!',
        detail:
          tuned === 4
            ? 'All four strings are ready. Time to play!'
            : `Your ${id} string is ready. Pick the next one.`,
      };
    case 'turn':
      return advice.tool === 'fine' ? fineTuner(id, advice.turn) : peg(id, advice.turn);
    case 'hold':
      return { headline: 'Hold it!', detail: `Stop turning. Keep playing your ${id} string.` };
    case 'play-again':
      return {
        headline: 'Play it again',
        detail: `I couldn't hear that clearly. Play only the ${id} string.`,
      };
    case 'other-string':
      return {
        headline: `Is that your ${advice.heard} string?`,
        detail: `You picked ${id}. Check the string and play it again.`,
        hint: `Sure it was ${id}? Then don't turn anything. Get a grown-up.`,
      };
    case 'get-help':
      return {
        headline: "Stop. Don't turn",
        detail: `The ${id} string is a long way out. Get a grown-up or your teacher.`,
      };
    case 'stuck':
      return {
        headline: 'Stop turning',
        detail: `The ${id} string isn't getting closer. Get a grown-up to check it's the right one to turn.`,
      };
  }
}

function fineTuner(id: StringId, turn: 'tighter' | 'looser'): Message {
  return {
    headline: turn === 'tighter' ? 'Tighter' : 'Looser',
    detail: `Turn the little ${id} screw ${turn === 'tighter' ? 'right' : 'left'}, just a bit. Then play again.`,
    hint: "Screw won't turn, or no screw? Get a grown-up.",
  };
}

function peg(id: StringId, turn: 'tighter' | 'looser'): Message {
  const way = turn === 'tighter' ? 'up, toward the scroll' : 'down, away from the scroll';
  return {
    headline: turn === 'tighter' ? 'Tighter' : 'Looser',
    detail: `Grown-up job: roll the front of the ${id} peg ${way}. Tiny turn, then play again.`,
    hint: 'Face the front of the cello, and push the peg in as you turn.',
  };
}

export const ASKING: Message = {
  headline: 'Tap Allow',
  detail: 'Your device is asking to use the microphone.',
  hint: 'No question on the screen? Open this page in Safari itself, not inside another app.',
};

export const PROBLEMS: Record<MicrophoneProblem, Message> = {
  denied: {
    headline: "I can't hear you",
    detail:
      'The microphone is blocked for this page. Get a grown-up to allow it, then tap the button.',
    hint: 'iPhone or iPad: open Settings, Apps, Safari (or Chrome), and set Microphone to Ask or on. Already on? Close the browser fully, or restart the device.',
  },
  missing: {
    headline: 'No microphone',
    detail: "This device doesn't have a microphone I can use.",
  },
  unsupported: {
    headline: "I can't listen here",
    detail: 'Open this page in Safari, at an address that starts with https.',
  },
  interrupted: {
    headline: 'I stopped listening',
    detail: 'Tap the button to start again.',
    hint: 'Still not working? Close the app fully and open it again.',
  },
};
