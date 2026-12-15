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
- **Count what is ready, not what is in the group.** In the Signals list a
  thing Bolt is still planning is in "Ready to hand off" but has no Hand off
  button yet, so Hand off N counts only the ones with a plan
  (`thing-groups.ts`, tested in `thing-groups.test.ts`).
