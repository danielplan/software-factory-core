// The rows of a trace that is a rolling window: each new step goes at its
// end and, once the window is full, the oldest drops off. A row keeps its
// own key while it is there, so the others stay where they are instead of
// every row moving up (and drawing again) for each step.

// How many of the old steps dropped off the front to give the new ones: the
// least shift that leaves the rest of the old steps as the start of the
// new. All of them when nothing is left of the old (another list, not a
// window moved on).
export function shiftOf(old: string[], steps: string[]): number {
  for (let shift = 0; shift < old.length; shift++) {
    const left = old.length - shift;
    if (left > steps.length) continue;
    if (old.slice(shift).every((step, at) => step === steps[at])) return shift;
  }
  return old.length;
}

export type Row = { key: number; step: string };

// The rows now, in the order of their keys; the keys count the steps from
// the first one this list ever had, so a row's key never changes.
export type Rows = {
  steps: string[];
  // The key of the first of `steps`.
  first: number;
  // The rows the last step pushed off the front, until they have faded.
  gone: Row[];
};

export function startRows(steps: string[]): Rows {
  return { steps, first: 0, gone: [] };
}

// The rows after the list became `steps`.
export function nextRows(rows: Rows, steps: string[]): Rows {
  const shift = shiftOf(rows.steps, steps);
  const moved = shift < rows.steps.length;
  return {
    steps,
    first: rows.first + shift,
    // A window moving on fades its oldest rows out; another list simply
    // replaces the old one.
    gone: moved
      ? rows.steps
          .slice(0, shift)
          .map((step, at) => ({ key: rows.first + at, step }))
      : [],
  };
}

export const rowsOf = (rows: Rows): Row[] =>
  rows.steps.map((step, at) => ({ key: rows.first + at, step }));
