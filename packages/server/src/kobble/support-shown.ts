// What Sprocket did that is worth a card under its answer: a signal made and
// a card paused. The extension whose tool did it says so (a hand-off's or a
// button's `shown`); Sprocket's talk keeps what was shown during a turn and
// writes each as a block at the end of its answer, which the chat draws as
// a card (dashboard: lib/persona-proposal.ts, components/layout/action-card.tsx):
//
//   ```did
//   kind: paused
//   number: 87
//   detail: Checkout redesign
//   ```
//
// The words of the card are the page's, in the team's language; the block
// holds only what happened.

export type Shown =
  | { kind: "signal"; id: string; detail: string }
  | { kind: "paused"; number: number; detail: string };

// The second line of a card is a few words, on one line.
const MOST = 60;

export function detailOf(words: string): string {
  const one = words.replaceAll("`", "").replaceAll(/\s+/g, " ").trim();
  return one.length <= MOST ? one : `${one.slice(0, MOST - 1).trimEnd()}…`;
}

function blockOf(shown: Shown): string {
  const which =
    shown.kind === "signal" ? `id: ${shown.id}` : `number: ${shown.number}`;
  return `\`\`\`did\nkind: ${shown.kind}\n${which}\ndetail: ${detailOf(shown.detail)}\n\`\`\``;
}

// The answer with a card for each thing shown, under its words.
export function withShown(reply: string, shown: Shown[]): string {
  if (shown.length === 0) return reply;
  return [reply, ...shown.map(blockOf)].filter(Boolean).join("\n\n");
}
