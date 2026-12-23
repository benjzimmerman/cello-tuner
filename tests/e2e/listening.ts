import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, type Page, type TestInfo } from '@playwright/test';
import { tone } from '../unit/tones';

/** Writes four seconds of bowed-sounding tone and a gap as a WAV, for use as the microphone. */
function writeWav(path: string, hz: number): void {
  const rate = 48000;
  const sound = tone(hz, { rate, length: rate * 4, snr: 25, amplitude: 0.1 });
  const samples = new Int16Array(rate * 5);
  sound.forEach((v, i) => {
    samples[i] = Math.round(Math.max(-1, Math.min(1, v)) * 32767);
  });
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.byteLength, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.byteLength, 40);
  writeFileSync(path, Buffer.concat([header, Buffer.from(samples.buffer)]));
}

/** Opens the app in a browser whose microphone hears the given pitch. */
export async function hearing(
  hz: number,
  info: TestInfo,
  use: (page: Page) => Promise<void>,
): Promise<void> {
  mkdirSync(info.outputDir, { recursive: true });
  const wav = info.outputPath('microphone.wav');
  writeWav(wav, hz);
  const browser = await chromium.launch({
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${wav}`,
    ],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
    await page.goto(info.project.use.baseURL ?? '');
    await use(page);
  } finally {
    await browser.close();
  }
}
