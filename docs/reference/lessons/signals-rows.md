# Lessons from the Signals list and its rows

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit with rows that act, leave and animate on Signals and the board's lists, and what do we keep doing because of them?

- **A row that leaves slides out from the press, not from its removal.**
  The list refresh can drop the row before the server's answer arrives,
  which cuts a slide that waits for it. Keep: the row's hook sets
  "leaving" at the click (`use-thing-act.ts`), the row takes
  `animate-thing-out` at once and goes back to `animate-thing-in` if the
  call fails. Under reduced motion `index.css` turns every animation off, so
  the row simply stays until the list drops it
  ([run](../../../runs/issue-554-quicker-hand-off-on-signals.md)).
- **One row, one acting hook.** The opened part of a Signals row made its
  own `useThingAct`, so a press inside it did not slide the row out and the
  pills stayed usable, so a second press could hand off twice. Keep: the row
  creates the hook once and hands it down (`acting`)
  ([run](../../../runs/issue-554-quicker-hand-off-on-signals.md)).
- **A prototype's button can do less than the card says.** The agreed
  prototype's Explore on a Hand off row only moved it to Explore first, so
  the row never left; the card said it opens an exploration. Keep: read what
  each prototype button calls, compare with the card's words, and say any
  difference in the run.
- **Bulk actions on the board's cards run one after the other.** Each hand-off
  makes a card and rewrites Sieve's file; Hand off N calls the route once
  per ready thing in a loop and stops at the first failure
  (`hand-off-ready.ts`), not with `Promise.all`.
- **New animations go to `motion.css`, not `index.css`.** `index.css` is far
  over the size limit and may not grow; Tailwind's `@theme` block works in an
  imported file. The shared rules are on
  [motion and quick actions](../design-motion.md).
- **A design chat that was never saved is not built.** Card #554 built the
  first prototype of the Signals page; about 25 more rounds of the owner's
  design lived only in the exploration's chat, which stays out of git, and
  were built a card later (#595) from the words the card quoted. Keep: what
  the owner asked in a chat is on the card or in the saved prototype before
  the build; the card's quoted words are the only source a build can have
  ([run](../../../factory/runs/issue-595-signals-x24-rest.md)).
- **Count what can be handed off, not what is in the list.** Only a bug is
  handed off, and not while Bolt is planning it, so Hand off N bugs counts
  those (`hand-off-ready.ts`, tested in `hand-off-ready.test.ts`).
- **A new field of Sieve's file gets a default, so an older file still
  reads.** `.sorting.json` is read strictly, and a file that does not fit reads
  as never gone through. A topic, a short and a longer description were added
  with defaults, so signals from before sit in "Not sorted yet" with no
  migration ([run](../../../factory/runs/issue-628-topic-stories-for-signals.md)).
- **Go through them in the demo is a real Claude run.** In a copy's demo server
  the button calls the owner's Claude, so a run shows the real filing and
  words (about two minutes for seven signals); seed `.sorting.json` in the demo
  project's `kobble/signals/` to look at the other states.
- **A test of Sieve's run gives the stand-in Claude its answers in the order
  of the calls.** One run is the filing, then one call for each touched signal
  (in the page's order, three at a time), then Bolt's plans. An answer left
  out makes that call fail, and a failed describe or plan keeps the older
  words quietly, so a test that skips one still passes and shows the wrong
  words. Keep: give every call its answer (`wordsSaid` in `sort-fixture.ts`),
  and find the filing call by its position, not as "the second"
  ([run](../../../factory/runs/issue-628-topic-stories-for-signals.md)).
- **The page counts signals, the Home block and the sidebar still count
  quotes.** Both read the same file, so "4 new" on Home and three signals on
  the page differ. Uncertain whether one number is wanted; it is in the run's
  Later ([run](../../../factory/runs/issue-628-topic-stories-for-signals.md)).
