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

## Result

A build now gets the explorations its card names, also the ones that are only
on this computer. The builder is told where they are, and told when one cannot
be had.

**How to try it:** make a card from an exploration that is not committed, send
it to To do, and look at what the builder built and said.

### Proof

It works as intended: all 4 promises proven.

The situation, in the copy's demo project, with the real builder: an
exploration X-7 that was never committed. The words to add stood only on its
drawing ("Made with tangerines in Ledro."), the commit message wish only in
its conversation ("Agreed with Mia"). Card #912 named X-7 and an exploration
X-99 that does not exist.

1. **Promise:** A build gets the card's exploration, conversation and drawing pictures, though it is not committed.
   - **Did:** Moved #912 to To do and switched the builder on in the Factory page.
   - **Mocked:** the made-up exploration and card.
   - **Saw:** The pull request adds "Made with tangerines in Ledro." to the README and its commit says "Agreed with Mia". Neither is in the card.
     ![the pull request of #912](factory/runs/issue-813-pr-912.png)
   - **Verdict:** Proven: the builder could only know both from the copied exploration.
2. **Promise:** A build that carries on gets it too.
   - **Did:** Watched #912 go through its later steps in the card's Live tab.
   - **Saw:** The feature check, a conversation of its own, said the line is "matching the X-7 drawing". Card #913's check said the same of its line.
     ![the Live tab](factory/runs/issue-813-run-912.png)
   - **Verdict:** Proven: a later step read the drawing.
3. **Promise:** The copy is for reading only and never becomes part of the card's changes.
   - **Did:** First #912, then, after the fix below, card #913 from the same exploration; read every commit of each branch and the pull request's file list.
   - **Saw:** #912 committed the copy (and took it out again): the demo project does not ignore `factory/scratch/`. With the fix, no commit of #913 holds any exploration file. Its pull request lists the README, two run files and one screenshot. The exploration in the project is unchanged.
     ![the pull request of #913](factory/runs/issue-813-pr-913.png)
   - **Verdict:** Proven: after the fix, in the same project that let it in.
4. **Promise:** When this computer lacks an exploration, the builder is told, goes by the card and says what it could not see.
   - **Did:** Opened #912 in Review.
   - **Saw:** "The earlier sketch in X-99: it could not be had on this computer." The card was built anyway.
     ![#912 in Review](factory/runs/issue-813-912-card.png)
   - **Verdict:** Proven: said on the card, and the build finished.

### Journeys

1. **A card planned in an exploration is built.** Steps: made X-7 and #912 in
   the demo project, moved the card to To do, switched the builder on,
   watched the Live tab, opened the card in Review and its pull request.
   Happened: as in the Proof. No failed requests from the page seen on the
   way.
2. **The same after the fix.** Steps: restarted the server, made #913, moved
   it to To do. Happened: it reached Review; no exploration file in any commit.
   The builder was switched off afterwards, and #48 and #49 moved back to To do.

The AI was the real one. The demo's board and local pull requests stood in for
GitHub.

### Fixed while checking

- The copied explorations now ignore themselves in git, so a project whose
  ignore file lacks `factory/scratch/` cannot commit them; with a test.

### Later

- The demo project's `factory/.gitignore` lacks `scratch/`, so other scratch
  files (browser snapshots) and the card's pictures can still be committed
  there. Factories set up or upgraded by the core ignore that folder.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** A card built from a design exploration that only exists on this computer now reads its talk and drawings, and says so when one is missing. All 4 points were seen working.
