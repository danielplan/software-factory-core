// The words of a choice's option where the card has little room: the card
// shows its short name (clamped to a few lines), and pointing at it shows
// the whole name and what it means; the table's cells of one option in one
// short line, for the ways of answering without a table.

type Option = { name: string; difference: string };
type Point = { label: string; cells: Record<string, string> };

// The whole of an option, shown when it is pointed at: its name, then what
// it means.
export function optionHint(option: Readonly<Option>): string {
  return [option.name, option.difference]
    .map((one) => one.trim())
    .filter(Boolean)
    .join("\n");
}

// The option's cells of the choice's table, in one short line.
export function cellsOf(points: readonly Point[] | undefined, key: string) {
  return (points ?? [])
    .map((point) => `${point.label}: ${point.cells[key] ?? "—"}`)
    .join(" · ");
}
