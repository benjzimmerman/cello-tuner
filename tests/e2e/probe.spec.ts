import { test } from '@playwright/test';

// Temporary: compares two ways of faking a missing microphone, to find an intermittent failure.
const fail = `async () => { throw new DOMException('', 'NotFoundError'); }`;
for (const [name, script] of [
  ['instance', `navigator.mediaDevices.getUserMedia = ${fail}`],
  ['prototype', `MediaDevices.prototype.getUserMedia = ${fail}`],
] as const) {
  for (let i = 0; i < 80; i++) {
    test(`probe ${name} ${i}`, async ({ page }) => {
      await page.addInitScript(script);
      await page.goto('./');
      const own = await page.evaluate(
        "Object.hasOwn(navigator.mediaDevices, 'getUserMedia') + '/' + MediaDevices.prototype.getUserMedia.toString().includes('native')",
      );
      await page.getByRole('button', { name: 'Start listening' }).click();
      await page.waitForTimeout(700);
      const heading = await page.locator('#headline').textContent();
      const after = await page.evaluate("Object.hasOwn(navigator.mediaDevices, 'getUserMedia')");
      console.log(`PROBE ${name} | ${heading} | own/native ${own} | own after ${after}`);
    });
  }
}
