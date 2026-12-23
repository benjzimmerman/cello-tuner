/** Keeps the screen on while both hands are busy tuning. Quietly does nothing if unsupported. */
export function keepAwake(): () => void {
  let released = false;
  let lock: WakeLockSentinel | null = null;
  navigator.wakeLock
    ?.request('screen')
    .then((granted) => {
      lock = granted;
      if (released) void granted.release();
    })
    .catch(() => {});
  return () => {
    released = true;
    void lock?.release();
  };
}
