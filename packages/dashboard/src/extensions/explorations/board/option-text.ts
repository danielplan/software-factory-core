// The table's cells of one option, in one short line, for the ways of
// answering without a table. Words are never folded or cut: the card wraps
// them whole.

type Point = { label: string; cells: Record<string, string> };

// The option's cells of the choice's table, in one short line.
export function cellsOf(points: readonly Point[] | undefined, key: string) {
  return (points ?? [])
    .map((point) => `${point.label}: ${point.cells[key] ?? "—"}`)
    .join(" · ");
}
