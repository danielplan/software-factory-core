// Watches an interactive sketch's frame: it says it is alive twice a second.
// One silent for a few seconds (its script never ends) or saying its script
// failed is stopped, so the board stays usable.

export const SILENT_MS = 5000;
const CHECK_MS = 1000;

// Whether the sketch has gone silent. A page that was itself held up (a
// background tab, a busy computer) starts counting again.
export function silent(at: {
  now: number;
  checked: number;
  heard: number;
  hidden: boolean;
}): { gone: boolean; heard: number } {
  const late = at.now - at.checked > CHECK_MS * 3;
  if (at.hidden || late) return { gone: false, heard: at.now };
  return { gone: at.now - at.heard > SILENT_MS, heard: at.heard };
}

export function watchSketch(
  heard: { current: number },
  stop: () => void,
): () => void {
  let checked = Date.now();
  heard.current = checked;
  const timer = setInterval(() => {
    const now = Date.now();
    const next = silent({
      now,
      checked,
      heard: heard.current,
      hidden: document.hidden,
    });
    checked = now;
    heard.current = next.heard;
    if (next.gone) stop();
  }, CHECK_MS);
  return () => {
    clearInterval(timer);
  };
}
