// The words of a choice on the card, shown whole: an option's short name and
// its one-line difference, the table's cells wrapped. Only words longer than
// the kobold may write now (boards from before the limit) are folded to a
// few lines, with a More to open them; and the table's cells of one option
// in one short line, for the ways of answering without a table.

type Point = { label: string; cells: Record<string, string> };

// The most letters of an option's difference the kobold may write (the
// server refuses more); a table's cell is a few words.
export const MOST_DIFFERENCE = 90;
export const MOST_CELL = 120;

// Words too long to show whole on the card: they are folded, with a More.
export function folded(text: string, most: number): boolean {
  return text.trim().length > most;
}

// The option's cells of the choice's table, in one short line.
export function cellsOf(points: readonly Point[] | undefined, key: string) {
  return (points ?? [])
    .map((point) => `${point.label}: ${point.cells[key] ?? "—"}`)
    .join(" · ");
}
