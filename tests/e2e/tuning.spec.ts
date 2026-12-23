import { expect, test } from '@playwright/test';
import { STRING_IDS, STRINGS } from '../../src/strings';
import { hearing } from './listening';

const cases = [
  { cents: -20, headline: 'Tighter', detail: /screw right/ },
  { cents: 20, headline: 'Looser', detail: /screw left/ },
  { cents: -150, headline: 'Tighter', detail: /Grown-up job.*peg up/ },
  { cents: 150, headline: 'Looser', detail: /Grown-up job.*peg down/ },
  { cents: 0, headline: 'In tune!', detail: /ready/ },
];

for (const id of STRING_IDS) {
  for (const { cents, headline, detail } of cases) {
    test(`${id} string ${cents} cents out says ${headline}`, async ({ browserName: _ }, info) => {
      await hearing(STRINGS[id].hz * 2 ** (cents / 1200), info, async (page) => {
        await page.getByRole('button', { name: `${id} string` }).click();
        await page.getByRole('button', { name: 'Start listening' }).click();
        await expect(page.getByRole('heading', { name: headline })).toBeVisible();
        await expect(page.locator('#detail')).toHaveText(detail);
        await expect(page.locator('#detail')).toContainText(id);
      });
    });
  }
}

test('a different string gets a question, not a turn', async ({ browserName: _ }, info) => {
  await hearing(STRINGS.G.hz, info, async (page) => {
    await page.getByRole('button', { name: 'D string' }).click();
    await page.getByRole('button', { name: 'Start listening' }).click();
    await expect(page.getByRole('heading', { name: 'Is that your G string?' })).toBeVisible();
  });
});

test('turning that does not help ends in stop, and try again clears it', async ({
  browserName: _,
}, info) => {
  await hearing(STRINGS.A.hz * 2 ** (-150 / 1200), info, async (page) => {
    await page.getByRole('button', { name: 'Start listening' }).click();
    await expect(page.getByRole('heading', { name: 'Stop turning' })).toBeVisible({
      timeout: 25_000,
    });
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { name: 'Stop turning' })).toBeHidden();
  });
});

test('stop turns the microphone off', async ({ browserName: _ }, info) => {
  await hearing(STRINGS.A.hz, info, async (page) => {
    await page.evaluate(() => {
      const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (wanted) => {
        const stream = await real(wanted);
        Object.assign(window, { stream });
        return stream;
      };
    });
    const trackState = () =>
      page.evaluate(
        () => (window as unknown as { stream: MediaStream }).stream.getAudioTracks()[0]?.readyState,
      );
    await page.getByRole('button', { name: 'Start listening' }).click();
    await expect(page.locator('#status')).toHaveText(/hear you|Listening/);
    expect(await trackState()).toBe('live');
    await page.getByRole('button', { name: 'Stop listening' }).click();
    await expect(page.getByRole('button', { name: 'Start listening' })).toBeVisible();
    expect(await trackState()).toBe('ended');
  });
});
