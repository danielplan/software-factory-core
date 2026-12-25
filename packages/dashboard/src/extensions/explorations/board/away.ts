// Cards put away: listed under the card taken instead (else under the first
// one still there), and drawn only when a person asks to see them. Plain
// rules, so they are checked.

type Card = {
  id: string;
  kind: string;
  away?: boolean | undefined;
  awayFor?: string | undefined;
};

// Which cards are listed under which.
export function awayUnder(things: Card[]): Map<string, string[]> {
  const cards = things.filter((one) => one.kind === "card");
  const there = cards.filter((one) => !one.away);
  const under = new Map<string, string[]>();
  for (const card of cards) {
    if (!card.away) continue;
    const host = there.find((one) => one.id === card.awayFor) ?? there[0];
    if (!host) continue;
    under.set(host.id, [...(under.get(host.id) ?? []), card.id]);
  }
  return under;
}

// The ids of the cards not drawn: put away, and not asked for. With nothing
// left to list them under, they are all drawn.
export function foldedCards(things: Card[], shown: string[]): Set<string> {
  const folded = new Set<string>();
  for (const [host, ids] of awayUnder(things))
    if (!shown.includes(host)) for (const id of ids) folded.add(id);
  return folded;
}
