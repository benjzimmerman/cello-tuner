# Cello tuner

Pick a string, play it, and see which way to turn. Made for a child with a phone or tablet on the music stand.

- Listens through the device's microphone. Nothing is recorded or sent.
- Points to the little screw (fine tuner) for small changes, and to the right peg, with a grown-up, for big ones.
- Says stop when the string is far out, or when turning isn't helping.
- Works offline once opened, and from the home screen.

## Put it on an iPhone or iPad

Open the site in Safari, then Share, then Add to Home Screen. Then run through
[the device checklist](docs/device-checklist.md) once with the real cello.

## Develop

Needs Node 22.

```
npm ci
npm run dev      # http://localhost:5173/cello-tuner/ (localhost may use the microphone without HTTPS)
npm run check    # lint, types, unit tests, build, browser tests
```

`src/guidance.ts` holds the tuning rules, `src/coach.ts` the timing, `src/pitch.ts` the listening, `src/words.ts`
every word on screen. [PLANNING.md](PLANNING.md) has the design and the reasons.

## Deploy

Every push to `main` that passes the checks goes to GitHub Pages.
One-time setup: Settings, Pages, Source: **GitHub Actions**.
