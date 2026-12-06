// Which of the browser's uncaught errors the factory keeps for feedback.
// The notice that a resize observer's loop was cut short is not an error:
// a layout took one more frame to settle and nothing broke.

const HARMLESS = /^ResizeObserver loop/;

export function worthKeeping(message: string): boolean {
  return !HARMLESS.test(message);
}
