/** Owns the microphone. It never records: it only looks at the latest moment of sound. */
import { detectPitch } from './pitch';

export type MicrophoneProblem = 'denied' | 'missing' | 'unsupported' | 'interrupted';

export interface MicrophoneEvents {
  onPitch(hz: number | null, now: number): void;
  /** Called once if listening ends for any reason other than stop(). The reason is for fault-finding. */
  onProblem(problem: MicrophoneProblem, reason: string): void;
}

const WINDOW = 8192;
const INTERVAL_MS = 66;
const RESUME_LIMIT_MS = 2000;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Call from a tap: iOS only starts audio from a user gesture. Returns a stop function. */
export async function listen(events: MicrophoneEvents): Promise<() => void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    events.onProblem('unsupported', isSecureContext ? 'no microphone API' : 'not https');
    return () => {};
  }

  // Asked first, so nothing can fail or use up the tap before the browser's question appears.
  const asking = navigator.mediaDevices.getUserMedia({
    // Voice processing removes low notes, so ask for the raw sound.
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  // Also started within the tap: iOS keeps audio suspended otherwise.
  let audio: AudioContext | null = null;
  let audioError: unknown;
  try {
    audio = new AudioContext();
    audio.resume().catch(() => {});
  } catch (error) {
    audioError = error;
  }

  let stream: MediaStream | null = null;
  let source: MediaStreamAudioSourceNode;
  let analyser: AnalyserNode;
  try {
    stream = await asking;
    if (!audio) throw audioError;
    source = audio.createMediaStreamSource(stream);
    analyser = audio.createAnalyser();
    analyser.fftSize = WINDOW;
    // Not connected to the speakers, so she never hears herself back.
    source.connect(analyser);
  } catch (error) {
    for (const track of stream?.getTracks() ?? []) track.stop();
    void audio?.close();
    events.onProblem(problemFrom(error), reasonFrom(error));
    return () => {};
  }

  return follow(audio, stream, source, analyser, events);
}

async function follow(
  audio: AudioContext,
  stream: MediaStream,
  source: MediaStreamAudioSourceNode,
  analyser: AnalyserNode,
  events: MicrophoneEvents,
): Promise<() => void> {
  const samples = new Float32Array(WINDOW);

  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    audio.onstatechange = null;
    for (const track of stream.getTracks()) track.stop();
    source.disconnect();
    void audio.close();
  };
  const interrupted = (reason: string) => {
    if (stopped) return;
    stop();
    events.onProblem('interrupted', reason);
  };
  const onVisibility = () => {
    if (document.hidden) interrupted('page hidden');
  };

  const timer = setInterval(() => {
    if (audio.state !== 'running') return;
    analyser.getFloatTimeDomainData(samples);
    events.onPitch(detectPitch(samples, audio.sampleRate), performance.now());
  }, INTERVAL_MS);
  document.addEventListener('visibilitychange', onVisibility);
  for (const track of stream.getTracks()) {
    track.addEventListener('ended', () => interrupted('track ended'));
    track.addEventListener('mute', () => interrupted('track muted'));
  }

  // A call or Siri suspends audio, and iOS can then leave resume() waiting forever.
  // Starting again needs a new tap, so give up and say so.
  await Promise.race([audio.resume().catch(() => {}), wait(RESUME_LIMIT_MS)]);
  if (audio.state !== 'running') interrupted(`audio ${audio.state}`);
  else if (document.hidden) interrupted('page hidden');
  else {
    audio.onstatechange = () => {
      if (audio.state !== 'running') interrupted(`audio ${audio.state}`);
    };
  }
  return stop;
}

function problemFrom(error: unknown): MicrophoneProblem {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing';
  return 'interrupted';
}

const reasonFrom = (error: unknown): string =>
  error instanceof Error || error instanceof DOMException
    ? `${error.name} ${error.message}`.trim()
    : 'unknown';
