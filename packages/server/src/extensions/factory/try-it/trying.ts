// Whether this Kobble is a copy a card is being tried in: the factory tells
// every product it starts for "Try it" whose version it is (FACTORY_TRY_CARD,
// FACTORY_TRY_COMMIT, run.ts), and the page shows the card's number, so no
// one takes the copy for their own Kobble.

export type Trying = { card: number; commit: string } | null;

export function tryingIn(env: NodeJS.ProcessEnv = process.env): Trying {
  const card = Number(env["FACTORY_TRY_CARD"]);
  if (!Number.isInteger(card) || card <= 0) return null;
  return { card, commit: (env["FACTORY_TRY_COMMIT"] ?? "").slice(0, 7) };
}
