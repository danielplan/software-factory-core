// The board as the owner's assistant reads it out: the cards not done yet,
// by column, and what the builder asks on the cards it got stuck on.

type Card = {
  number: number;
  title: string;
  pullRequest?: number | null;
  builtBy?: { who?: string; here?: boolean } | null;
};
type Stuck = {
  number: number;
  note?: string;
  text?: string;
  ask?: { question?: string; where?: string } | null;
};
export type BoardRead = {
  problem?: string | null;
  builder?: { on?: boolean; working?: unknown };
  columns?: { id: string; title: string; cards: Card[] }[];
  stuck?: Stuck[] | null;
};

export function boardLines(read: BoardRead, all: boolean): string[] {
  const builder = read.builder?.on ? "Builder on" : "Builder off";
  const columns = (read.columns ?? []).filter(
    (column) => all || column.id !== "done",
  );
  return [
    read.problem ? `${builder} · ${read.problem}` : builder,
    ...columns.flatMap((column) =>
      column.cards.map((card) => cardLine(column.title, card)),
    ),
    ...(read.stuck ?? []).flatMap(stuckLines),
  ];
}

function stuckLines(one: Stuck): string[] {
  const asked = one.ask?.question ?? one.text?.slice(0, 400) ?? "";
  const note = one.note ?? "stuck";
  const lines = [`\nStuck #${String(one.number)} (${note}): ${asked}`];
  if (one.ask?.where) lines.push(`  Where: ${one.ask.where}`);
  return lines;
}

function cardLine(column: string, card: Card): string {
  const pull = card.pullRequest ? ` · PR #${String(card.pullRequest)}` : "";
  const elsewhere =
    card.builtBy && card.builtBy.here === false
      ? ` · built by ${card.builtBy.who ?? "someone"} elsewhere`
      : "";
  return `${column.padEnd(12)} #${String(card.number)} ${card.title}${pull}${elsewhere}`;
}
