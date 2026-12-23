/** Owns the microphone. It never records: it only looks at the latest moment of sound. */
import { detectPitch } from './pitch';

export type MicrophoneProblem = 'denied' | 'missing' | 'unsupported' | 'interrupted';

export interface MicrophoneEvents {
  onPitch(hz: number | null, now: number): void;
  /** Called once if listening ends for any reason other than stop(). */
  onProblem(problem: MicrophoneProblem): void;
}

const WINDOW = 8192;
const INTERVAL_MS = 66;

/** Call from a tap: iOS only starts audio from a user gesture. Returns a stop function. */
export async function listen(events: MicrophoneEvents): Promise<() => void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    events.onProblem('unsupported');
    return () => {};
  }

  // Created before the permission prompt, while the tap still counts as a gesture.
  const audio = new AudioContext();
  void audio.resume();

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // Voice processing removes low notes, so ask for the raw sound.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (error) {
    void audio.close();
    events.onProblem(problemFrom(error));
    return () => {};
  }

  const analyser = audio.createAnalyser();
  analyser.fftSize = WINDOW;
  // Not connected to the speakers, so she never hears herself back.
  const source = audio.createMediaStreamSource(stream);
  source.connect(analyser);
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
  const interrupted = () => {
    if (stopped) return;
    stop();
    events.onProblem('interrupted');
  };
  const onVisibility = () => {
    if (document.hidden) interrupted();
  };

  const timer = setInterval(() => {
    if (audio.state !== 'running') return;
    analyser.getFloatTimeDomainData(samples);
    events.onPitch(detectPitch(samples, audio.sampleRate), performance.now());
  }, INTERVAL_MS);
  document.addEventListener('visibilitychange', onVisibility);
  for (const track of stream.getTracks()) {
    track.addEventListener('ended', interrupted);
    track.addEventListener('mute', interrupted);
  }

  // A call or Siri suspends audio. Starting again needs a new tap, so say so.
  try {
    await audio.resume();
  } catch {
    // Reported just below.
  }
  if (audio.state !== 'running' || document.hidden) interrupted();
  else {
    audio.onstatechange = () => {
      if (audio.state !== 'running') interrupted();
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
