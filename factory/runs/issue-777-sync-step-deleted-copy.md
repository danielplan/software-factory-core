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

1. **Promise:** A card whose build copy's folder was deleted still builds.
   - **Did:** In the demo project, registered the folders `card-908` and `card-909` with git, deleted them (git listed both as prunable), made cards #908 and #909, moved them to To do and switched Bolt on.
   - **Mocked:** the folders were registered and deleted by hand, not left behind by an earlier build.
   - **Saw:** Both folders were made again on their cards' branches. Both cards passed Sync with main and Implement and reached Check the feature.
     ![#909 past the sync step](factory/runs/issue-777-card-909.png)
   - **Verdict:** Proven: a person sees the card move on through its steps.
2. **Promise:** A deleted older `build` folder that still holds the card's branch does not stop the card.
   - **Did:** For #909, also added `build` on `factory/issue-909` and deleted its folder before starting.
   - **Mocked:** the older folder was made by hand.
   - **Saw:** #909 took its branch in its own folder and built; git no longer lists `build`.
     ![#909 past the sync step](factory/runs/issue-777-card-909.png)
   - **Verdict:** Proven.
3. **Promise:** When borrowed packages cannot be moved into place, the card installs them the normal way.
   - **Did:** Gave the demo project a root package and set its installed packages up so the second move fails (`extras` links to `.` in git, and is a real folder with packages in the project). Then started #908 and #909.
   - **Mocked:** the demo project's package folders. The move fails for real, inside the running builder.
   - **Saw:** Both cards built. Their packages lacked the marker file the project's packages carry, so they were installed, not borrowed. The same setup run once more through the branch's install step printed "Borrowed packages could not be put in place … installing them instead: Error: ENOENT … rename", ran `npm ci`, and left no passing folder behind.
   - **Verdict:** Proven.
4. **Promise:** Two cards started together both pass the sync step.
   - **Did:** Set "Cards at once" to 2 in the demo project and switched Bolt on with #908 and #909 in To do.
   - **Saw:** "Building 2 cards"; both went through the sync step at once and showed Refactor about a minute later.
     ![both cards building](factory/runs/issue-777-both-implement.png)
   - **Verdict:** Proven.
5. **Promise:** The earlier fixes stay: packages go over a linked packages folder, and one copy's installs run one at a time.
   - **Did:** Removed the failing setup, replaced #909's packages folder with a link to the project's, and started #909 again.
   - **Mocked:** the link was made by hand.
   - **Saw:** #909 passed Sync with main. The link became a real folder with the borrowed packages (marker file there); the project's own folder was unchanged. Two cards installing side by side are promise 4; the one-at-a-time code is unchanged.
     ![#909 after the sync step](factory/runs/issue-777-linked-packages.png)
   - **Verdict:** Proven.

### Journeys

1. **Two cards with deleted copies, started together.** Steps: the setups of promises 1 to 4, then the Factory page: switch Bolt on, open each card's Live tab. Happened: both showed "Sync with main" done and went on. No console errors. The AI was the real one; the board and the outside world were the demo's stand-ins.
2. **A card whose packages folder is a link.** Steps: move #909 to To do, switch Bolt on, open its Live tab. Happened: Take the card, Sync with main and Check if main fixes it were done. No console errors.

Tests: the three changed test files pass (21 tests). The full `verify` run is the factory's next step.

Made in the demo project: cards #908 and #909 (now in Backlog, with #48 and #49
moved there too), a local commit with a root package on its `main` (nothing
pushed), and "Cards at once" 2. Bolt is switched off again.

### Later

- A person's own deleted folder that git still lists on a card's branch still stops that card until `git worktree prune`.
- Noticed, not from this card (no page code changed): opening `/factory?card=44` or `?card=909` directly showed the board without the card's panel.
- Add example settings files for `packages/dashboard/.env` and `packages/server/.env`.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** Cards built even after their build copy was deleted, and when borrowed packages could not be used. All 5 points were seen working.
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
