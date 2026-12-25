# A ticket in the list

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does a card of Sieve's things offer without being opened, and what is Hand off N?

Part of [Sieve](sieve.md). The rules for every list are in
[list](../ui/patterns/list.md) and [row actions](../ui/components/row-actions.md).

## What a ticket shows

One row: the round icon of its type, the title, one line (why Sieve suggests
it next, else what it says), one button and a small **X** for Dismiss. The
button is the ticket's way out: **Hand off** (clear), **Yes, do it** (easy),
**Explore** (open), or **Add to #N** for an open card about the same. A bug
also shows what its [try-out](sieve-try-out.md) found. A row opens in place
(see [Sieve](sieve.md)). On a phone the pills show only their icons.

## Hand off N clear ones

In the head of **Next**, when it holds more than one clear ticket. It hands
them off in one run on the server, one after the other, at once. When one
cannot be handed off, the others still go; the page says why, and that ticket
says it on its row until it is handed off again. The ready row
([Sieve](sieve.md)) hands off the same way.

## While it waits

Making a card takes a while, so the signal stays where it is:

- **Hand off** reads **Handing off…** with a spinner and the other buttons
  rest; **Dismiss** waits the same way, the X spinning. With Hand off N clear
  ones all of them say so and leave together when the run ends.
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

`packages/dashboard/src/extensions/signals/`: `thing-row.tsx`, `thing-open.tsx`,
`main-button.tsx`, `way-out.ts`, `ticket-group.tsx`, `hand-off-all.tsx`,
`use-hand-off-all.ts`, `ready-row.tsx`, `use-asked-open.ts`,
`use-thing-act.ts`, `thing-leaving.tsx` and
`leaving.ts` (the slide away). Checked by tests: the way out and reordering
(`signals-arrange.test.ts`), waiting, refusal, failure and handing off several
(`sort-working.test.ts`), which tickets are ready
(`ready.test.ts`), which tickets slide away
(`signals-leaving.test.ts`). Looked at in the browser, not by a test: the rows,
folding, a phone's width. Not checked: a real GitHub board.

## Editing

An edit to a ticket's title or text also reaches its issue when the issue is
not Sieve's to write: somebody else's, or one that is a person's now
(`issue-words.ts`). Only what was changed is written, when the board answers,
at the latest at **Hand off**.
