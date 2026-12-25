# Merging

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: when does a card's work go into main: on **Merge**, or by itself once everything is proven, and what happens when it clashes?

The build line ends with **Open the pull request**, **Everything proven?** and
**Merge** ([decision 0113](../../decisions/0113-the-drawn-line-is-the-whole-logic.md)),
and nothing runs after it. A card merges by itself only when **Auto-merge** is on
and everything is proven: the feature check
proved every promise, looked at all of it and listed nothing as not checked
(`builder/proven-step.ts`). Anything else waits in Review for **Merge**, and the
card says why.

Whether it is on is always shown at the head of Review, as a pill with the
switch: "Auto-merge on" or "Auto-merge off" (`auto-merge.tsx`, also on the
decision step of **How it builds**). A line under the column's name says what
waits there: with it on, "Proven cards merge by themselves. These need you."
(the first sentence alone when nothing waits); off, "Every card waits for your
Merge." The switch is the builder's setting "When a card passes its checks" in
Settings, so each place changes the others. When saving fails, the switch stays
as it was and the problem is said under it. Switching it on leaves the cards
already in Review waiting for **Merge**.

A card is merged only when all tests passed on exactly its code, with the
newest main in it (`builder/merge-step.ts`,
[the build line](build-line.md#the-same-code-is-never-tested-twice)).
Otherwise it goes back to **All tests**; after three times it waits in Review. A code host that cannot merge, or
refuses, leaves it in Review too. When another computer merged in between and
the merged code differs from what was checked, the builder makes a stuck card
"Check main: …". One factory merges one card at a time.

**Merge** (in the card panel, on a clashing card, `software-factory card merge
<number>`, or Sprocket's `merge_card`) counts as the yes: **Merge means
merged** ([decision 0962](../../decisions/0962-merge-runs-on-the-spot.md)).
A branch that holds the newest main, with all tests passed on its code, is
merged at once. Otherwise a merge job starts (`builder/merge-run.ts`): bring
main in, let the agent settle the files that clash, run all tests (the agent
fixes red ones, one round), merge. Nothing else runs: no check of main, no
Build, no Try it. The card stays in Review and says where it is ("Bringing in
main", "Settling 2 files", "Running all tests", "Merging"), and what the agent
changed is said in the note.

- It needs no place of "Cards at once", runs while Bolt is off or waits to
  restart, and Kobble restarts only after it. It is kept on disk, so a restart
  carries it on; another computer leaves the card alone.
- One merge at a time (`builder/merge-queue.ts`); the next says "Merges after
  #942". A card merging by itself whose main moved joins the same line.
- **Stop** works until the merge itself; what was committed is kept. A test
  run already going finishes first. A card merging by itself goes to Review,
  as it does when its merge fails, so the builder never takes it up again.
- It stops only with one question on the card in Review: a clash it cannot
  settle, or tests still red. Main moving on starts it again, three times.

**Resolve** is the same job without the merge. An agent merges only on the
owner's word. A card an older Kobble sent back to To do with a merge or
resolve ask still walks the runner's steps
([decision 0058](../../decisions/0058-resolve-only-brings-main-in.md)).

A card's pull request button has the colour of its state: green when it is
ready for review, grey as a draft or closed (closed is struck through), purple
once merged, red when it clashes with main, with **Resolve** and **Merge**
under it (`conflict-box.tsx`).

## When something is not proven

A card with a feature check says what to do next, in one answer with its main
button ([review answer](review-answer.md)); Merge asks first unless that answer
is Ready to merge or Safe to merge. What follows is what a card without an
answer shows, and what is under the answer.

A card whose last review-ready note says something was not seen (a promise
the feature check did not prove, or the owner's word that no proof is needed:
`builder/not-proven.ts`, read back in `builder/not-seen.ts`) shows a yellow
chip on its board card that says how much ("1 of 10 not seen"), with one
short line under the title saying what, in the product's words ("The Live
tab with a real builder at work", and "and 2 more" when there are several).
Its panel lists each, above the pull request (`not-seen.tsx`): what, why in a
few words, and how to try it; what was proven is folded under it with its
pictures (`proof-list.tsx`). Only the check's Proof decides: the builder's
own doubts (its finish's `not_proven`) are given to the check to settle, so
one it proved is no mark; a card whose line has no feature check shows the
builder's list instead, and a card already in Review follows the same rule
from the proof kept on its note. It never merges by itself. **Merge** in the
panel asks first and lists the lines
("Merge anyway" or Cancel); the server refuses a merge without `anyway` and
answers with the lines (`merge-routes.ts`), so the page's ask is not the only
guard.

A list of what the check did not check (a browser, a language) is not such a
mark: every promise can be proven beside it. The card's panel shows it under
**Not checked**, the card does not merge by itself, and **Merge** merges it
without asking. Sprocket's
`merge_card` and `card merge` get the same refusal, tell the team what is not
proven, and press again with `anyway` (`--anyway`) only after their yes.
