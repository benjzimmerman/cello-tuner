import { expect, test } from '@playwright/test';

/** Replaces the microphone with one that fails in the given way. */
const failWith = (name: string) =>
  `navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('', '${name}'); }`;

test('a refused microphone is explained and can be retried', async ({ page }) => {
  await page.addInitScript(failWith('NotAllowedError'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Start listening' }).click();
  await expect(page.getByRole('heading', { name: "I can't hear you" })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start listening' })).toBeEnabled();
});

test('a missing microphone is explained', async ({ page }) => {
  await page.addInitScript(failWith('NotFoundError'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Start listening' }).click();
  await expect(page.getByRole('heading', { name: 'No microphone' })).toBeVisible();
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
