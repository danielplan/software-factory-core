# A row of Sieve's things

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does a row of Sieve's things offer without being opened, and what is Hand off all?

Part of [Sieve](sieve.md). The rules for every list are in
[motion and quick actions](../design-motion.md).

## What a row shows

The quick actions are always on the row, no hover needed:

- a dark **Hand off** pill, only on a thing that is **ready**: kind Hand
  off, with a plan from Bolt, and Bolt not planning it now;
- a grey **Explore** pill, on every thing: it puts the signals into an
  exploration and opens it (whichever way Sieve judged the thing);
- a small **X** for Dismiss.

On a phone the pills show only their icons. A ready thing has a green check
on its icon (the words "Ready: has a clear plan" for a screen reader and the
tooltip). The icon is the source's round tile; a thing from no persona and
one from the Backlog share the same grey tile, with a person and an inbox on it.

## Hand off all

Above the list, beside Sieve's line, **Hand off all N ready** shows when two
or more of the things shown are ready (the source chips' filter counts). It
hands off only the ready ones, one after the other (each makes a card, so
never side by side). When one fails the rest stop, the page says why, and
the ones done stay done.

## Motion

A thing handed off, explored or dismissed slides out as soon as it is
pressed, and comes back when it did not go; with Hand off all every ready
row slides out. New rows fade in. None of it moves under reduced motion.

## Where it lives and what was checked

`packages/dashboard/src/extensions/signals/`: `hand-off-ready.ts` (what is
ready; Hand off all), `use-hand-off-all.ts`, `thing-quick.tsx` (the pills and
the check), `thing-row.tsx`. Checked by a test: which things are ready and
Hand off all going one at a time (`hand-off-ready.test.ts` in the dashboard).
Looked at in the browser, not by a test: the pills, the check, the slide out.
