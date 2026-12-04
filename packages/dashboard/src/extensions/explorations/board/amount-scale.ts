// A choice answered with a number, as its slider shows it. With stops (two
// or more marks, and not `between`), the slider moves from stop to stop,
// evenly spaced on the track with their values under it; otherwise it moves
// along the scale by its step, its marks shown where they fall. It starts
// at the value the kobold recommends; under it, what the value shown means
// (the nearest mark's words). Plain rules, so they are checked.

type Mark = { at: number; says: string };
export type Scale = {
  min: number;
  max: number;
  step: number;
  value: number | null;
  marks?: Mark[];
  between?: boolean;
  recommended?: number;
};

// The values to pick, when the scale has stops; null when any value is
// (and on an older board whose answer is off its marks: shown as given).
export function stopsOf(scale: Scale): number[] | null {
  const marks = scale.marks ?? [];
  if (scale.between === true || marks.length < 2) return null;
  const stops = marks.map((one) => one.at).toSorted((a, b) => a - b);
  return scale.value === null || stops.includes(scale.value) ? stops : null;
}

// Where the slider starts: the answer given, else the value recommended,
// else the first stop or the scale's start.
export function startOf(scale: Scale): number {
  return scale.value ?? scale.recommended ?? stopsOf(scale)?.[0] ?? scale.min;
}

// The slider's own scale: a stop's place (0, 1, 2 …) with stops, else the
// value itself.
export function sliderOf(scale: Scale): {
  min: number;
  max: number;
  step: number;
  at: (value: number) => number;
  value: (at: number) => number;
} {
  const stops = stopsOf(scale);
  if (!stops)
    return {
      min: scale.min,
      max: scale.max,
      step: scale.step,
      at: (value) => value,
      value: (at) => at,
    };
  return {
    min: 0,
    max: stops.length - 1,
    step: 1,
    at: (value) => nearest(stops, value),
    value: (at) => stops[at] ?? stops[0] ?? scale.min,
  };
}

// The place of the stop nearest to a value.
function nearest(values: number[], value: number): number {
  let best = 0;
  values.forEach((one, at) => {
    if (Math.abs(one - value) < Math.abs((values[best] ?? 0) - value))
      best = at;
  });
  return best;
}

// The ticks under the track: each mark's value, where it stands along the
// track (0 to 100), and whether its value is written under it (the number
// alone; the unit is in the value above): not when it would run into the
// one written before it.
export function ticksOf(
  scale: Scale,
): { at: number; left: number; named: boolean }[] {
  const stops = stopsOf(scale);
  const placed = stops
    ? stops.map((at, place) => ({
        at,
        left: (place / (stops.length - 1)) * 100,
      }))
    : (scale.marks ?? [])
        .map((one) => ({
          at: one.at,
          left: ((one.at - scale.min) / (scale.max - scale.min)) * 100,
        }))
        .toSorted((a, b) => a.left - b.left);
  let last = -Infinity;
  return placed.map((tick) => {
    const named = tick.left - last >= ROOM;
    if (named) last = tick.left;
    return { ...tick, named };
  });
}

// How far apart, along the track, two written values stand at least.
const ROOM = 12;

// What a value means: the words of its mark, or of the nearest one.
export function meaningOf(scale: Scale, value: number): string | null {
  const marks = scale.marks ?? [];
  if (marks.length === 0) return null;
  const at = nearest(
    marks.map((one) => one.at),
    value,
  );
  return marks[at]?.says ?? null;
}
