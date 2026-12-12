// A time limit counted from the moment it is set, on the clock's own time
// (Date.now unless a test moves it). A timer set from the event loop's
// earlier moment (before a long stop, or a sleep) rings early; it is then
// set again for what is left, so a call never starts with its time already
// used up. Returns what takes the limit away.
export function stopAfter(
  within: number,
  stop: () => void,
  now: () => number = Date.now,
): () => void {
  const started = now();
  let timer: NodeJS.Timeout | undefined;
  const arm = (ms: number) => {
    timer = setTimeout(() => {
      const left = within - (now() - started);
      if (left > 0) arm(left);
      else stop();
    }, ms);
  };
  arm(within);
  return () => {
    clearTimeout(timer);
  };
}
