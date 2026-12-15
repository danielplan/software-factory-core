# A card of Sieve's things

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does a card of Sieve's things offer without being opened, and what is Hand off N?

Part of [Sieve](sieve.md). The rules for every list are in
[motion and quick actions](../design-motion.md).

## What a card shows

Each sorted thing is a small card of its own (rounded, a gap between cards,
compact), in one of two folding groups: **Ready to hand off** and **To
explore**. Under its title, one line: where it came from, and how many
people said it when more than one (a persona counts once). While Bolt is
making its plan the line says "Bolt is planning it…".

The quick actions are always on the card, no hover needed:

- a grey **Hand off** pill, first, only on a thing that is **ready**: kind
  Hand off, with a plan from Bolt, and Bolt not planning it now;
- an outlined white **Explore** pill, on every thing: it puts the signals
  into an exploration and opens it (whichever way Sieve judged the thing);
- a small **X** for Dismiss.

No hand-off button in the list is black, green or blue; blue is for **Add
interviews or notes** and **Go through them** only. On a phone the pills show
only their icons. A ready thing has a green check on its icon (the words
"Ready: has a clear plan" for a screen reader and the tooltip). The icon is
the source's round tile; a thing from no persona and one from the Backlog
share the same grey tile, with a person and an inbox on it.

## Hand off N

At the right end of the **Ready to hand off** title, **Hand off 2** (the real
count) shows when two or more things in that group are ready. It hands off
only the ready ones of that group (the source chips' filter counts), one after
the other (each makes a card, so never side by side), at once and with no
extra question: each hand-off is a card in To do that can be taken back.
When one fails the rest stop, the page says why, and the ones done stay done.

## Motion

A thing handed off, explored or dismissed slides out as soon as it is
pressed, and comes back when it did not go; with Hand off N every ready card
slides out. New cards fade in; a group folds and unfolds in 200 ms. None of
it moves under reduced motion.

## Where it lives and what was checked

`packages/dashboard/src/extensions/signals/`: `hand-off-ready.ts` (what is
ready; Hand off N), `use-hand-off-all.ts`, `thing-groups.ts` (the two groups,
who said a thing, a card's second line), `thing-group.tsx` (the folding
group), `thing-quick.tsx` (the pills and the check), `thing-row.tsx`.
Checked by tests: which things are ready and Hand off N going one at a
time (`hand-off-ready.test.ts`), the two groups, who said a thing and the
second line (`thing-groups.test.ts`, both in the dashboard). Looked at in
the browser, not by a test: the cards, the pills, the check, the folding, the
slide out.
