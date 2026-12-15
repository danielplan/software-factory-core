// Every time in a value moved by some milliseconds, for a world started now
// (its times are written for its clock) and for an old record. Dates move by
// whole days.

export const DAY_MS = 86_400_000;

const DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function moved(value: unknown, shift: number): unknown {
  if (typeof value === "string") return movedTime(value, shift);
  if (Array.isArray(value)) return value.map((item) => moved(item, shift));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, moved(item, shift)]),
    );
  return value;
}

function movedTime(text: string, shift: number): string {
  if (DATE_TIME.test(text))
    return new Date(Date.parse(text) + shift).toISOString();
  if (DATE.test(text)) {
    const days = Math.round(shift / DAY_MS);
    return new Date(Date.parse(`${text}T00:00:00Z`) + days * DAY_MS)
      .toISOString()
      .slice(0, 10);
  }
  return text;
}
