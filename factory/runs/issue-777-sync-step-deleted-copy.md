# #777 The sync step fails on a deleted build copy

Card: https://github.com/danielplan/software-factory-core/issues/777

## Plan and checks

- A deleted build copy is forgotten and made again by itself.
  Check: `packages/core/test/copy-remade.test.ts`, and the deleted-folder test
  in `packages/server/test/one-card-one-owner.test.ts`.
- When borrowed packages cannot be put in place, install them the normal way.
  Check: `packages/server/test/install-clone.test.ts`.
- Keep the existing fixes (linked `node_modules`, one install at a time per copy).
  Check: their existing tests.

## Reach

- `Workspace.ensure()` makes every copy the factory works in (plans, builds).
- `bringFromProject` is only used by `installIfStale`.
- Main now gives each card its own folder (decision 0108). A deleted older
  `build` folder still held the card's branch: fixed in `free-branch.ts`.

## Refactor review

Read the diff with its callers (`Workspace.prepareSharedBranch`,
`heldElsewhere`, `installIfStale`). No code change: each fix sits where the
copy, the branch or the packages are already handled.

## Later

- A person's own deleted folder that git still lists on a card's branch still
  stops that card until `git worktree prune`.

## Result

A card no longer stops at the sync step when its build copy was deleted: git's
old entry is taken over and the copy is made again. When borrowed packages
cannot be put in place, they are installed the normal way.

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** A card whose build copy's folder was deleted is built anyway.
   - **Did:** In the demo project, registered the folders `card-908` and `card-909` with git, deleted them (git listed them as prunable), made cards #908 and #909, moved them to To do and switched Bolt on.
   - **Mocked:** the folders were registered and deleted by hand, not left behind by an earlier build.
   - **Saw:** Both folders were made again on their cards' branches. Take the card, Sync with main, Implement and Refactor showed as done, and the cards went on to Check the feature. (Both demo cards later stopped at Record learnings, because the demo's own check had added its screenshots to the card's changes.)
     ![#908 past the sync step](factory/runs/issue-777-check-908.png)
   - **Verdict:** Proven: the cards moved well past the sync step.
2. **Promise:** A deleted older `build` folder that still holds the card's branch does not stop the card.
   - **Did:** For #909, also added `build` on `factory/issue-909` and deleted its folder before starting.
   - **Mocked:** the older folder was made by hand.
   - **Saw:** #909 took its branch in its own folder and was built; git no longer listed `build`. On the board Bolt showed "Building 2 cards".
     ![both cards building](factory/runs/issue-777-check-two-cards.png)
   - **Verdict:** Proven.
3. **Promise:** When borrowed packages cannot be moved into place, the card installs them the normal way.
   - **Did:** Gave the demo project a top-level package and set its package folders up so that moving the second one fails. Started #908 and #909. Then started #910 with the same project packages and nothing set to fail.
   - **Mocked:** the demo project's package folders (`extras` links to `.` on the cards' branches). The move fails for real.
   - **Saw:** #908 and #909 passed the sync step, and their packages lacked the marker file that the project's packages carry: installed, not borrowed. #910's packages had the marker: borrowed. The same failing setup run through the branch's install step printed "Borrowed packages could not be put in place … installing them instead: Error: ENOENT … rename" and ran `npm ci`.
     ![#908 went on](factory/runs/issue-777-check-908.png)
   - **Verdict:** Proven.
4. **Promise:** Two cards started together both pass the sync step.
   - **Did:** Set the demo project's "Cards at once" to 2 and switched Bolt on with #908 and #909 in To do.
   - **Saw:** "Building 2 cards". Both passed Sync with main within the same three seconds and went on to Implement.
     ![both cards building](factory/runs/issue-777-check-two-cards.png)
   - **Verdict:** Proven.
5. **Promise:** The earlier fixes stay: packages go over a linked packages folder, and one copy's installs run one at a time.
   - **Did:** Made the copy for #910 with its packages folder linked to the project's, then let Bolt build it.
   - **Mocked:** the link was made by hand.
   - **Saw:** #910 passed Sync with main and reached Implement. The link became a real folder with the borrowed packages; the project's own folder was unchanged. The one-at-a-time code is unchanged, and two cards installing side by side is promise 4.
     ![#910 past the sync step](factory/runs/issue-777-check-910.png)
   - **Verdict:** Proven.

### Journeys

1. **Two cards with deleted copies, started together.** Steps: the setups of promises 1 to 4, then the Factory page: switch Bolt on, open #908's card. Happened: its Live tab showed the steps up to Check the feature. No console errors from the page. The AI was the real one; the board and the outside world were the demo's stand-ins.
2. **A card whose packages folder is a link.** Steps: move #910 to To do with Bolt on, open its Live tab. Happened: Take the card, Sync with main and Check if main fixes it were done, Implement was running. Pause then showed the card as Held.

Made in the demo project: cards #908, #909 (stopped, in Backlog) and #910
(paused), with #48 and #49 moved to Backlog. The top-level package and "Cards
at once" 2 are taken out again. Bolt is switched off.

### Later

- A folder of a person's own that was deleted but that git still lists on a card's branch still stops that card (tried: "already used by worktree") until `git worktree prune`.
- The full `verify` run is the factory's next step.
- Whether the Kobble versions in the reports already had the linked-folder and one-at-a-time fixes is not known.
- Add example settings files for `packages/dashboard/.env` and `packages/server/.env`.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** Cards were built even after their build copy was deleted, and when borrowed packages could not be used. All 5 points were seen working.
- Suggestion for every company: the deleted-worktree lesson in
  `docs/reference/lessons/build-copies-and-packages.md` holds for any tool that
  keeps git worktrees.

## Checks, round 3

`card-controls.test.ts` failed now and then: a board reading asked for during
a reading ended with the older one. `BoardWork.refresh()` now waits for the
reading it asked for (`board-refresh.test.ts`).

## Bringing main in: the same fix from #694

Main had fixed the same board reading in #694 in the meantime. Its version of
`board-work.ts` and `board-refresh.test.ts` is kept, ours is dropped.

## Refactor review after bringing main in

Read the diff against main again (`free-branch.ts`, `workspace.ts`,
`package-donors.ts`, their tests and docs). No code change. On this code the
type check and the nearby tests pass.
