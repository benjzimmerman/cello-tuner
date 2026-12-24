/** Every word the child reads. Short, one action at a time. */
import type { CoachAdvice } from './coach';
import type { MicrophoneProblem } from './microphone';
import type { StringId } from './strings';

export interface Message {
  headline: string;
  detail: string;
  /** Small print for when the main instruction does not work. */
  hint?: string;
  /** What to do, in order, when it takes more than one action. */
  steps?: string[];
}

/** Where the page is open. The microphone is switched on in a different place for each. */
export type Place = 'home-screen' | 'safari' | 'chrome' | 'other';

export function placeFrom(userAgent: string, standalone: boolean, touch: boolean): Place {
  if (standalone) return 'home-screen';
  if (/CriOS/.test(userAgent)) return 'chrome';
  // An iPad calls itself a Macintosh, but a Mac has no touch screen. Other iOS browsers and
  // apps also say Safari, and have their own switch.
  const device = /iPhone|iPad/.test(userAgent) || (touch && /Macintosh/.test(userAgent));
  const safari = /Version\/.*Safari/.test(userAgent);
  const another = /Chrome|FxiOS|EdgiOS|GSA|OPT|OPiOS|Ddg|DuckDuckGo/.test(userAgent);
  return device && safari && !another ? 'safari' : 'other';
}

const LAST_STEP = 'Come back and tap Start listening.';
const UNBLOCK: Record<Place, string[]> = {
  safari: [
    'Open the Settings app, then Apps (if you see it), then Safari.',
    'Tap Microphone and choose Ask.',
    `${LAST_STEP} Then tap Allow.`,
  ],
  chrome: [
    'Open the Settings app, then Apps (if you see it), then Chrome.',
    'Turn Microphone on.',
    `${LAST_STEP} Then tap Allow.`,
  ],
  'home-screen': [
    'Close this app fully and open it again.',
    'Tap Start listening, then Allow.',
    'No question? In the Settings app, open Apps, then Safari, and set Microphone to Ask. Then try again.',
  ],
  other: ["Allow the microphone for this page in your browser's settings.", LAST_STEP],
};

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

export function problemMessage(problem: MicrophoneProblem, place: Place): Message {
  if (problem !== 'denied') return PROBLEMS[problem];
  return {
    headline: "I can't hear you",
    detail: 'The microphone is switched off. Ask a grown-up to do this:',
    steps: UNBLOCK[place],
    hint:
      place === 'safari'
        ? "Already set to Ask? Check Website Settings in Safari's page menu too. Or restart the device."
        : 'Already on? Restart the device and try again.',
  };
}

const PROBLEMS: Record<Exclude<MicrophoneProblem, 'denied'>, Message> = {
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
