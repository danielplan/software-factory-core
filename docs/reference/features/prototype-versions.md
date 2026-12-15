# Prototype versions

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: how is every version of a prototype kept, how does the team go back to an earlier one, and what do Doodle and the Expert know about the current version?

## What it does

- **History.** Every version is kept with the prototype on the board (its
  `history`, oldest first, the newest 60): each build (a commit on its
  branch: when, what was asked, Doodle's own line), each choice of a variant
  over the others (a note, no commit), and each going back. A version keeps
  what the board said of the prototype then (its name, variants, page and
  states) and the version it was made on (`on`).
- **Go back** makes an earlier version (an older idea, or one of an
  idea's changes) the prototype
  again, as a new version on top: the old version's files become a new
  commit on the branch (`git read-tree` of its commit, then committed and
  pushed), so every later version stays and can be gone back to as well.
  The board's record of the prototype (its variants too) is as it was
  then, the version's pictures are the new one's, and a prototype that ran
  is started again on it. Going back waits for what is under way: the next turn of Doodle's
  starts after the last build's check is over, and while a persona tests the
  prototype it is refused until the test ends (`workable.ts`). It is never a
  build (`history.ts`, `version-keeping.ts`,
  `going-back.ts`; [decision 0030](../../decisions/0030-variants-as-boxes-versions-go-back-on-top.md)).
- **Doodle and the Expert know the current version and the ideas**: the
  board they read says, for each prototype, which version is current (and
  when the team went back to an earlier one), its history in short lines
  (`prototype-words.ts`), and its ideas: the ones the team went on from
  and the one or ones live now, each with its number of changes
  (`lane-words.ts`).
- A variant chosen and a version gone back to are in the usage log
  (`variant-chosen`, `version-restored`).
- **Every change is kept on the branch, every turn**
  ([kept changes](prototype-changes-kept.md)).
- The branch is pushed to origin once committed, so a teammate's computer
  opens it too; when it cannot be, the board says it is only on this
  computer. **Open** runs it with the product's prototype command, beside
  the others kept running; **Test** sends a persona to try it on that branch (a test of one day, [Testing](testing.md)).
