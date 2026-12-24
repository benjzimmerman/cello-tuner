import { expect, test } from '@playwright/test';

/**
 * Replaces the microphone with one that fails in the given way. Patches the prototype because
 * WebKit can discard navigator.mediaDevices between uses, taking a patch on it along.
 */
const failWith = (name: string) =>
  `MediaDevices.prototype.getUserMedia = async () => { throw new DOMException('', '${name}'); }`;

/** A working but silent microphone. Exposes the stream and the app's audio context. */
const SILENT_MICROPHONE = `
  const Real = AudioContext;
  window.AudioContext = class extends Real { constructor() { super(); window.audio = this; } };
  MediaDevices.prototype.getUserMedia = async () =>
    (window.stream = new Real().createMediaStreamDestination().stream);
`;

test('a refused microphone is explained and can be retried', async ({ page }) => {
  await page.addInitScript(failWith('NotAllowedError'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Start listening' }).click();
  await expect(page.getByRole('heading', { name: "I can't hear you" })).toBeVisible();
  await expect(page.locator('#steps li').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start listening' })).toBeEnabled();
});

test('asks for the microphone before anything else can fail', async ({ page }) => {
  await page.addInitScript(`
    MediaDevices.prototype.getUserMedia = () => { window.asked = true; return new Promise(() => {}); };
    window.AudioContext = class { constructor() { throw new Error('no audio'); } };
  `);
  await page.goto('./');
  await page.getByRole('button', { name: 'Start listening' }).click();
  await expect(page.getByRole('heading', { name: 'Tap Allow' })).toBeVisible();
  expect(await page.evaluate('window.asked')).toBe(true);
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByRole('button', { name: 'Start listening' })).toBeVisible();
});

test('lets go of the microphone when audio cannot start', async ({ page }) => {
  await page.addInitScript(SILENT_MICROPHONE);
  await page.addInitScript(
    "AudioContext.prototype.createAnalyser = () => { throw new Error('no analyser'); }",
  );
  await page.goto('./');
  await page.getByRole('button', { name: 'Start listening' }).click();
  await expect(page.locator('#reason')).toHaveText('Details: Error no analyser');
  expect(await page.evaluate('stream.getAudioTracks()[0].readyState')).toBe('ended');
  expect(await page.evaluate('audio.state')).toBe('closed');
});

test('says why it failed, for whoever is helping', async ({ page }) => {
  await page.addInitScript(failWith('NotAllowedError'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Start listening' }).click();
  await expect(page.locator('#reason')).toHaveText('Details: NotAllowedError');
});

test('a missing microphone is explained', async ({ page }) => {
  await page.addInitScript(failWith('NotFoundError'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Start listening' }).click();
  await expect(page.getByRole('heading', { name: 'No microphone' })).toBeVisible();
});

for (const [name, interrupt] of [
  ['a phone call', "stream.getAudioTracks()[0].dispatchEvent(new Event('mute'))"],
  ['audio being suspended', 'audio.suspend()'],
  [
    'leaving the app',
    "Object.defineProperty(document, 'hidden', { value: true, configurable: true });" +
      "document.dispatchEvent(new Event('visibilitychange')); delete document.hidden;",
  ],
] as const) {
  test(`${name} stops listening, and one tap starts it again`, async ({ page }) => {
    await page.addInitScript(SILENT_MICROPHONE);
    await page.goto('./');
    await page.getByRole('button', { name: 'Start listening' }).click();
    await expect(page.locator('#status')).toHaveText('Listening…');
    await page.evaluate(interrupt);
    await expect(page.getByRole('heading', { name: 'I stopped listening' })).toBeVisible();
    expect(await page.evaluate('stream.getAudioTracks()[0].readyState')).toBe('ended');
    await page.getByRole('button', { name: 'Start listening' }).click();
    await expect(page.locator('#status')).toHaveText('Listening…');
  });
}

test('audio that never starts gives the button back', async ({ page }) => {
  await page.addInitScript(SILENT_MICROPHONE);
  await page.addInitScript(`
    AudioContext.prototype.resume = () => new Promise(() => {});
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended', configurable: true });
  `);
  await page.goto('./');
  await page.getByRole('button', { name: 'Start listening' }).click();
  await expect(page.getByRole('heading', { name: 'I stopped listening' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start listening' })).toBeEnabled();
});

test('opens with no network after the first visit', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Start listening' })).toBeVisible();
  await expect(page.locator('#picture svg')).toBeVisible();
  const font = await page.evaluate(
    async () => (await document.fonts.load('20px "Baloo 2"')).length,
  );
  expect(font).toBe(1);
});

test('remembers a string without a fine tuner', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'For grown-ups' }).click();
  await page.getByRole('checkbox', { name: 'G' }).uncheck();
  await page.reload();
  await page.getByRole('button', { name: 'For grown-ups' }).click();
  await expect(page.getByRole('checkbox', { name: 'G' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'D' })).toBeChecked();
});

for (const [name, width, height] of [
  ['small iPhone', 320, 568],
  ['iPhone', 390, 844],
  ['iPhone sideways', 844, 390],
  ['iPad', 820, 1180],
  ['iPad sideways', 1180, 820],
] as const) {
  test(`fits on ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByRole('button', { name: 'Start listening' })).toBeInViewport({
      ratio: 1,
    });
    await expect(page.getByRole('button', { name: 'C string' })).toBeInViewport({ ratio: 1 });
  });
}
