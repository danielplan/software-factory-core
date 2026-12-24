# Card #832: a leftover packages folder never stops the card

Card: https://github.com/danielplan/software-factory-core/issues/832

## Plan and checks

1. A passing folder that cannot be removed no longer stops the step; packages
   are installed with `npm ci` when nothing could be borrowed. Built:
   `sweep` in `builder/package-donors.ts` uses `removeWhatItCan`, which now
   says in the log what it left. Check: `server/test/install-clone.test.ts`
   (a folder that cannot be removed, after a good and after a failed clone).
2. Prototype protection: kept, nothing rebuilt. Check:
   `server/test/prototype-start-copies.test.ts` (own home, told nothing of the
   running Kobble) and `server/test/second-kobble.test.ts` (refuses and says
   where the first runs). Tried live by the feature check (below).

## Reach

- `bringFromProject` has one caller, `installIfStale` (sync and the checks).
- `prototypes/packages.ts` (prototypes' and try copies' clone) removes its
  passing folder the same unguarded way: left, see Later.

## Refactor

Read the diff against its caller. No code change: `sweep` reuses the helper the
failed put-in-place already had, and no other code calls it. Sharing that helper
with `prototypes/packages.ts` would change how that path behaves, so it stays
under Later. No new library.

## Later

- `bringPackages` (`prototypes/packages.ts`) says it never fails, but a
  passing folder it cannot remove throws.

## Result

A leftover passing folder that cannot be removed no longer stops a card: it
stays, said in the log, and the packages are installed with `npm ci`. The
prototype protection was kept as it is. The check changed no code.

To try it: leave a folder that cannot be removed in a build copy's
`.kobble-cloning` before the card syncs; the card still builds.

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** When the clean-up of a half-copied folder fails, the card still reaches building.
   - **Did:** In the demo project, left a half-copied folder that cannot be removed in the new build copy, switched Bolt on and let card #913 run.
   - **Mocked:** A git hook in the demo project made the folder; it refuses removal with "permission denied" rather than "Directory not empty". The demo got one tiny local package, so that the sync step has something to copy.
   - **Saw:** The folder was still in the copy after the run. The run passed sync and building, and the card arrived in Review as "Ready to merge".
     ![card 913 in Review](factory/runs/issue-832-card-913.png)
   - **Verdict:** Proven: the failed clean-up did not stop the card.
2. **Promise:** Kobble carries on and installs the packages normally when it needs to.
   - **Did:** Looked at the packages of the same build copy.
   - **Mocked:** The same git hook and tiny package as in promise 1.
   - **Saw:** The copy had its packages installed (the tiny package, npm's record and the factory's "installed" mark) beside the folder that could not be removed. The case where copying succeeds and only the clean-up fails is covered by a test, not tried live.
   - **Verdict:** Proven: the packages were there and the card went on.
3. **Promise:** A prototype of Kobble started while a card builds lists only its own demo.
   - **Did:** Set card #914 to To do, started a prototype from exploration X-1 while it was building, opened the prototype and its project list.
   - **Mocked:** The demo project's prototype start ran a throwaway clone of this branch's Kobble, started by the running Kobble as a real prototype is.
   - **Saw:** The project list held one "Acme" and "Add project", while the running Kobble has Acme, Portal and Notes. Its board showed its own made-up cards, not #912 to #914, and its builder was off.
     ![the prototype's project list](factory/runs/issue-832-prototype-projects.png)
     ![the prototype's board](factory/runs/issue-832-prototype-board.png)
   - **Verdict:** Proven: the prototype saw only its own demo.
4. **Promise:** The card's build copy stays on its own branch while the prototype runs.
   - **Did:** With the prototype running, asked git in card #914's build copy for its branch.
   - **Mocked:** The same prototype start as in promise 3.
   - **Saw:** `factory/issue-914`; the prototype's own copies were on `proto/X-1-a` and `proto/X-1-b` in other folders. The card's run then passed every step on that branch.
   - **Verdict:** Proven: nothing switched the card's copy.
5. **Promise:** A second Kobble on the same project refuses and says where the first one runs.
   - **Did:** Started a second Kobble from the terminal on the demo project, with a home of its own and another port.
   - **Saw:** "Kobble is already running on this project, at http://localhost:20499. Use that one, or stop it first." It ended at once.
   - **Verdict:** Proven: it refused and named the running one.

### Journeys

1. **A card whose copy holds a leftover folder.** Cards #912 to #914 were made
   in the demo project (#48 and #49 moved to Backlog first). #912 ran before the
   stand-in applied; #913 is the proof. The builder is switched off again.
2. **A prototype beside a building card.** Exploration X-1, "Start over" on
   prototype A. The first tries showed a missing package because the throwaway
   clone was incomplete; completed, it loaded.
3. **A second Kobble.** One command in the terminal, as above.

Tests for the change and the prototype protection pass (18 of 18).

## Later

- A prototype does not start when a passing folder that cannot be removed is
  left in its copy (`prototypes/packages.ts`, which says it never fails):
  ![seen by the first check](factory/runs/issue-832-prototype-stopped.png)
