# Merging

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: when does a card's work go into main: on **Merge**, or by itself once Try it says it works, and what happens when it clashes?

The build line ends with **Open the pull request**, **Can it be merged?** and
**Merge** ([decision 0113](../../decisions/0113-the-drawn-line-is-the-whole-logic.md)),
and nothing runs after it. A card merges by itself only when **Auto-merge** is
on, Try it said `works` and at least one line on the card's page is ticked
(`builder/proven-step.ts`, [a card's page](card-page.md)). Open lines stop
nothing ([decision 1041](../../decisions/1041-try-its-word-decides-a-merge.md)).
Anything else waits in Review for **Merge**, and the card says why.

The switch stands at the head of Review beside the column's name, a label
"Auto-merge" and a small switch (`auto-merge.tsx`, also on the decision step of
**How it builds**). It is the builder's setting "When a card passes its checks"
in Settings, so each place changes the others. When saving fails, the switch
stays as it was and the problem is said under it. Switching it on leaves the
cards already in Review waiting for **Merge**.

A card is merged only when all tests passed on exactly its code, with the
newest main in it (`builder/merge-step.ts`,
[the build line](build-line.md#the-same-code-is-never-tested-twice)).
Otherwise it goes back to **All tests**; after three times it waits in Review. A code host that cannot merge, or
refuses, leaves it in Review too. When another computer merged in between and
the merged code differs from what was checked, the builder makes a stuck card
"Check main: …". One factory runs one merge job at a time.

**Merge** (on a card in Review, in its panel, on a clashing card, `software-factory card merge
<number>`, or Sprocket's `merge_card`) counts as the yes: **Merge means
merged** ([decision 0962](../../decisions/0962-merge-runs-on-the-spot.md)).
A branch that holds the newest main, with all tests passed on its code, is
merged at once. A card that merges by itself and that Try it changed goes to
the line without tests of its own first. Otherwise a merge job starts (`builder/merge-run.ts`): bring
main in, let the agent settle the files that clash, run all tests (the agent
fixes red ones, one round), merge. Nothing else runs: no check of main, no
Build, no Try it. The card stays in Review and says where it is ("Bringing in
main", "Settling 2 files", "Running all tests", "Merging"), and what the agent
changed is said in the note.

- It needs no place of "Cards at once", runs while Bolt is off or waits to
  restart, and Kobble restarts only after it. It is kept on disk, so a restart
  carries it on; another computer leaves the card alone.
- One job at a time (`builder/merge-queue.ts`); the next says "Merges after
  #942". A card merging by itself whose main moved, or that Try it changed,
  joins the same line.
- **Stop** works until the merge itself; what was committed is kept. A test
  run already going finishes first. A card merging by itself goes to Review,
  as it does when its merge fails, so the builder never takes it up again.
- It stops only with one question on the card in Review: a clash it cannot
  settle, or tests still red. Main moving on starts it again, three times.

## Cards tested together

When the line is free and more than one card waits to be merged, they go as a
group (`builder/merge-group.ts`, [decision 1053](../../decisions/1053-merging-does-not-hold-up-the-factory.md)):
the newest main, then each card in the line's order, then all tests once. Each
says "Running all tests, together with #12 and #14". Green, main goes straight
to the tested commit (`CodeHost.together`) and every card is Done with its own
note; main never holds only a part of a group.

- A card that clashes with main is settled on its own branch first; one that
  clashes with an earlier card of the group goes in a later round.
- Red, the group is dissolved: each card says "Red together with #12 and #14,
  now tested alone" and goes on its own. No agent fixes a group.
- **Stop** on one card takes it out, and the others start again without it. A
  card joining the line meanwhile waits for the next group. A Resolve never
  joins one.
- Main moving while they are tested (another computer) puts them together again
  from the newest main, three times at most.
- The group is kept with the line, so a restart goes on with the same cards.
  Each card keeps a run of its own in the history.
- On GitHub the last card's pull request is merged with a merge commit, which
  marks the others as merged too; where only squash or rebase are allowed, or a
  code host offers no `together`, cards merge one by one.

**Resolve** is the same job without the merge. An agent merges only on the
owner's word. A card an older Kobble sent back to To do with a merge or
resolve ask still walks the runner's steps
([decision 0058](../../decisions/0058-resolve-only-brings-main-in.md)).

A card's pull request button has the colour of its state: green when it is
ready for review, grey as a draft or closed (closed is struck through), purple
once merged, red when it clashes with main, with **Resolve** and **Merge**
under it (`conflict-box.tsx`).

## Before a person's Merge

A card Try it says `works` merges on **Merge** with nothing asked, whatever is
open. When the word is `needs you` or `broken`, **Merge** asks first, saying
what to look at or that it is broken, with the open lines ("Merge anyway" or
Cancel). The server refuses such a merge without `anyway` and answers with the
same (`merge-routes.ts`), so the page's ask is not the only guard. Sprocket's
`merge_card` and `card merge` get the refusal, tell the team, and press again
with `anyway` (`--anyway`) only after their yes.

A branch that changed after Try it looked (main brought in, a clash settled)
is looked at again, and after that only the word counts.
