# Prototype versions

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: how is every version of a prototype kept, how does the team go back to an earlier one, and what do Doodle and the Expert know about the current version?

## What it does

- **History.** Every version is kept with the prototype on the board (its
  `history`, oldest first, the newest 60): each build (a commit on its
  branch: when, what was asked, Doodle's own line) and each going back. A
  version keeps what the card said then (where it opens and its addresses) and
  the version it was made on (`on`).
- **Go back** (the arrow in the card's head) makes the version before the
  current one, as a new version on top: the old version's files become a new
  commit on the branch (`git read-tree` of its commit, then committed and
  pushed), so every later version stays and can be gone back to as well.
  The card's record is as it was
  then, the version's pictures are the new one's, and a prototype that ran
  is started again on it. Going back waits for what is under way: the next turn of Doodle's
  starts after the last build's check is over, and while a persona tests the
  prototype it is refused until the test ends (`workable.ts`). It is never a
  build (`history.ts`, `version-keeping.ts`,
  `going-back.ts`; [decision 0030](../../decisions/0030-variants-as-boxes-versions-go-back-on-top.md)).
- **Doodle and the Expert know the current version**: the board they read says
  which version is current and its history in short lines (`prototype-words.ts`).
- A version gone back to is in the usage log (`version-restored`).
- **Every change is kept on the branch, every turn**
  ([kept changes](prototype-changes-kept.md)).
- The branch is pushed to origin once committed, so a teammate's computer
  opens it too; when it cannot be, the board says it is only on this
  computer. **Open** runs it with the product's prototype command, beside
  the others kept running; **Test** sends a persona to try it on that branch (a test of one day, [Testing](testing.md)).
