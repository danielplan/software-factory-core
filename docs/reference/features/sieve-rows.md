# A card of Sieve's things

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does a card of Sieve's things offer without being opened, and what is Hand off N?

Part of [Sieve](sieve.md). The rules for every list are in
[list](../ui/patterns/list.md) and [row actions](../ui/components/row-actions.md).

## What a card shows

Each signal is a small card of its own (rounded, a gap between cards,
compact), in a folding group for its topic; signals from before topics are in
**Not sorted yet**, last. In front is one round icon for its **type** (a bug,
a wish or feedback, in the colours the page's types have), then the title and
the short description under it. While Bolt is making a bug's plan the line
says "Bolt is planning it…". Opened, a card shows the longer description and
**What we heard** (see [Sieve](sieve.md)). Where a source has no colour of its
own (the Backlog), and for someone no persona stands for, one grey round tile
stands in, each with its own glyph (an inbox, a person).

The quick actions are always on the card, no hover needed:

- an outlined white **Explore** pill, on every signal: it puts the quotes
  into an exploration and opens it;
- a grey **Hand off** pill, on a **bug** only (the type decides), disabled
  while Bolt is planning it; **Add to #N** when an open card is the same;
- a small **X** for Dismiss.

No hand-off button in the list is black, green or blue; blue is for **Add
interviews or notes** and **Go through them** only. On a phone the pills show
only their icons.

## Hand off N bugs

In the title line, left of **Add interviews or notes**, one grey **Hand off 2
bugs** (the real count) shows when two or more bugs are on the page. It hands
off every bug the page shows (the source chips' filter counts; a bug Bolt is
still planning waits), in one run on the server, one after the other (each
makes a card), at once and with no extra question: each hand-off is a card in
To do that can be taken back. When one fails the rest stop, the page says why,
and the ones done stay done.

## While it waits

Making a card takes a while, so the signal stays where it is:

- **Hand off** reads **Handing off…** with a spinner and the other buttons
  rest; **Dismiss** waits the same way, the X spinning. With Hand off N bugs
  all of them say so and leave together when the run ends.
- A failure says why and gives the buttons back, also when the team had left
  the page and came back.
- The server keeps what is being worked on (`working.ts`; `working` in
  `GET /api/kobble/signals`), so it shows after leaving and coming back, and a
  second press is refused: no card is made twice. It is kept in memory: a
  server stopped mid-way forgets it.
- **Explore** does not wait: the signal leaves as the exploration opens.

## Motion

A signal handed off or dismissed slides away and the list closes up, in a
quarter second, once it is done; an explored one slides at the press. New cards
fade in; a group folds and unfolds in 200 ms. None of it moves under reduced
motion.

## Where it lives and what was checked

`packages/dashboard/src/extensions/signals/`: `hand-off-ready.ts` (which can be
handed off: bugs), `hand-off-all.tsx`, `use-hand-off-all.ts`, `thing-groups.ts`
(topics, voices, places), `thing-group.tsx` (the folding group),
`thing-quick.tsx` (the pills), `thing-type.tsx` (the type's icon),
`thing-row.tsx`, `thing-open.tsx`, `use-thing-act.ts` (a card's buttons),
`thing-leaving.tsx` and `leaving.ts` (the slide away), `said.ts` (why something
failed). Checked by tests: only a bug can be handed
off (`hand-off-ready.test.ts`), waiting, refusal, failure and Hand off N bugs
(`sort-working.test.ts`), which signals slide away (`signals-leaving.test.ts`),
topics, voices and places (`thing-groups.test.ts`). Looked at in the browser,
not by a test: the cards, the pills, the folding, waiting with a slowed and a
failing card-making, the slide, a phone's width. Not checked: a real GitHub
board.
