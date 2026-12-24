# Card #813: the card's exploration is in the builder's copy

Card: https://github.com/danielplan/software-factory-core/issues/813

## Plan and checks

The card's agreed plan. Built:

- `cards/explorations.ts`: the explorations the card or a comment names (the
  folder path or the hand-off's mark) are copied from the project into the
  copy's `factory/scratch/card-explorations/<id>/`, afresh each turn. One only
  the copy has committed is read there; one on neither is said to be missing.
- `builder/build-agent.ts` tells every turn where they are.

Checks: `server/test/builder-card-explorations.test.ts`, one of them a build
turn with an uncommitted exploration (conversation and a drawing picture read
from the path the prompt gives).

## Reach

- `buildAgent` is the one place every build-line turn starts from, so build,
  fix and feature-check turns all get the section.
- `software-factory card show` is unchanged: it runs in the project, where the
  folders are.
- The guides still name `factory/kobble/explorations/<id>/`; the prompt's
  section says to read its folders wherever a guide names that path.

## Refactor

Read the diff against its one caller. A copy that failed (a full disk, a file
that cannot be read) stopped the whole turn, unlike a picture that cannot be
had: it is now said to the builder, with a test. The call site in `toldOf` is
simpler. No new library. Type check, lint on the changed files and the
exploration, picture and builder tests pass.

## Trap on this computer

`/tmp` had no free inodes: the copy's products did not start, and tests ran
with `TMPDIR` in `factory/scratch/tmp`.
