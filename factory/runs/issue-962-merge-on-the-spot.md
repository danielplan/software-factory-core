# #962 Merge does it on the spot

Card: https://github.com/danielplan/software-factory-core/issues/962

## Request

Merge (button, `card merge`, Sprocket) brings main in, settles a clash, runs all tests and merges, without the card going back to To do. The agreed plan is on the card.

## Plan and checks

1. A merge line made of the existing steps: sync with main, resolve-conflicts, all tests (one round of fix-checks), merge. Resolve: the same without merge. Test: the line.
2. A merge queue, one at a time, kept on disk, outside "Cards at once", the builder switch and the hold; a restart waits for it. Stop until the merge. Tests: each case of the card's "Testing".
3. Routes: merge (at once when the branch holds main and its tests passed on it), resolve, stop. Older Kobble's asks are still read.
4. The auto-merge at the end of a build hands to the same queue when main moved.
5. `software-factory card merge`, Sprocket, the factory and resolve-conflicts skills.
6. The board: where the card is, Stop, Resolve; en, de, it; the Board gallery.
7. Decision 0116, merging.md, build-line.md.

## Reach

- Board card in Review and In progress: the line saying where the merge is (new).
- Card panel: the same line; Merge buttons answer at once.
- Board gallery: a merging card and a waiting one.
- "Waits for the new Kobble": merges count as jobs under way.
