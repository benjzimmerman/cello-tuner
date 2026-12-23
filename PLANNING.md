# Cello Tuner: plan

## User story

A child learning cello picks a string (A, D, G, C), plays it, and is told in plain
words which tuner to turn, which way, and when to stop.

## Definition of Done

1. One tap starts the microphone. Refused, missing or interrupted microphone gives a plain message and a way to retry.
2. In Chromium, with cello-like audio as the microphone, each string gives the right instruction when flat, sharp and in tune, for both fine tuner and peg.
3. Pitch error under 2 cents on synthetic tones for every string at 20 dB signal to noise, including a weak fundamental. At 10 dB: under 2 cents, or no reading.
4. Never a turning instruction beyond 350 cents, for a misheard octave, or for another string. With a neighbour string ringing at 30%, even out of tune, at most 10 cents off or "play it again".
5. Three more tries (or 3-second stretches of sound) without progress stops the turning advice.
6. Opens with no network after the first visit, at the GitHub Pages path.
7. Audio is analysed on the device. Nothing is recorded, stored or sent.
8. Unit tests, type check, lint and browser tests are green.
9. `docs/device-checklist.md` passes on her device with a real cello. **Only the family can do this one.**

## Out of scope (v1)

Chromatic tuner, automatic string detection, other instruments, alternate tunings, adjustable A4, reference
tones, needle or cents display, accounts, history.

## Platform: static web app, not native iOS

- Browsers give the microphone only to secure (HTTPS) pages, so plain http on the home network cannot work.
  A home server with a trusted certificate would, but it needs setup on every device and the server always on.
- Native needs a rebuild every 7 days with free signing, or a paid Apple account, for the same function.
- No backend. GitHub Pages hosts it (Ben, 2026-12-23), which on a free account needs a public repo. So: nothing personal in here.

## Stack

Vite + TypeScript, no UI framework (one screen). Vitest for logic, Playwright for the browser, Biome for lint.
The offline worker is hand-written: 40 lines, against a plugin whose dependencies had open advisories.

## How it works

- `pitch.ts`: YIN on an 8192-sample window (170 ms at 48 kHz, 11 periods of low C), after a 1 kHz low-pass.
- `coach.ts`: five agreeing readings before any advice. Skips the start of each note. In tune at 5 cents for
  half a second in total, out again at 8. "Hold it" the moment the pitch reaches or passes the target, even mid-turn. Keeps the last instruction up after the sound stops, because she plays first and
  then reaches for the tuner.
- `guidance.ts`: every safety rule, in one pure function.

| Cents from target                                      | Instruction                                                                               |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| within 5                                               | In tune                                                                                   |
| up to 50                                               | Fine tuner: right (clockwise) tightens, left loosens. Peg if the string has no fine tuner |
| up to 350                                              | Peg, with a grown-up: front of the peg rolls up toward the scroll to tighten              |
| beyond, near an octave or third harmonic of the string | Play it again                                                                             |
| beyond, within 100 of another string                   | "Is that your G string?"                                                                  |
| beyond                                                 | Stop, get a grown-up                                                                      |

Peg directions never say left, right, clockwise or "toward you": those flip between a seated player and
someone facing the cello, and between the two sides of the pegbox. Pegs facing the front: G upper left,
C lower left, D upper right, A lower right.

## Known limits

- Loud, steady mains hum near 60 or 120 Hz can look like a flat C or D. The loudness gate should reject it; the
  device checklist tests that. If it fails, raise `MIN_LEVEL` in `pitch.ts`.
- Another instrument or voice at a string's pitch is heard as that string.

## What the plan review changed

A reviewer attacked the first draft. Main changes: octave check before the other-string check, the no-progress
stop, the peg wording above, a fine-tuner setting, a 50-cent (was 100) fine-tuner limit, the low-pass filter,
screen wake lock, stop-and-tap-again after an interruption, and an honest limit on what Chromium tests prove about Safari.
Not adopted: hiding the last instruction after 3 seconds. It stays until the next note, which is when it is needed.
