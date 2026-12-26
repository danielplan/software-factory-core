---
type: run
---

# Card #1053: Merging no longer holds up the factory

Card: https://github.com/danielplan/software-factory-core/issues/1053 (agreed plan there; no prototype).

## Plan and checks

1. Parts of a check side by side (core runner, product.json list, factory checks, CLI verify, push hook, Kobble's verify:all, three starters).
2. What Try it fixed is tested once (merging by itself: no tests before the merge line).
3. Cards that wait to merge are tested together (group, one run, all or none).
Then: one decision record, docs, demo check, timing.

## Decisions taken while building

- `commands.verify` = one command or `[{ name, command, after? }]`; `after` names an earlier part.
- Kobble's own product.json stays one command: the factory running here (0.16.7) cannot read a list. `verify:all` runs its parts side by side itself (scripts/verify-all.mjs); when tests and another part both fail, test lines are prefixed so the old unreliable-test rule cannot excuse the run.
- #1017 is not taken in (its fix is in reading test names and counts, not in parts).

## Progress

- [x] part 1
- [x] part 2
- [x] part 3
- [x] record (decision 1053), docs, demo
- [ ] timing: not measured, see below

## Seen in the demo

- A group of three and of four, at computer width: issue-1053-group-testing.png.
- A group of two at phone width: issue-1053-group-phone.png (nothing wider than the screen).
- A group with one red card, then each alone: issue-1053-group-red.png.
- Every card merged in a group is Done with a note naming the others.
- The demo found one bug the tests had missed: a card with no working copy here broke the group. Fixed, with a test.

## Timing

Not measured. One run of `npm run verify:all` on 26 December, with the checks of other cards running on the same computer (12 cores, load 16 to 36): build 119 s, lint 346 s, format 71 s, types 75 s, the rest under 10 s each; tests had not finished after 10 minutes, the longest a command may run while building. No before and after can be compared from this.

## Reach

- The merging line's words on cards (Review and In progress), phone and computer.
- The pipeline view's words for the pull request step.
- Where a product's commands are shown in settings (a list of parts reads as its commands).
- The Board gallery (exploration X-6) shows exploration cards, not factory cards: no case to add.

## Fixed while checking

- A group's history: every merged card kept "All tests" as running, none said
  who it shared the run with, a stopped group stayed running, and a card left
  out because it clashed with another showed as tested and merged. Fixed in
  `group-records.ts` (new) and `merge-group.ts`, asserted in
  `merge-group.test.ts`; seen again in the restarted demo (#932, #933).

### Journeys

1. **Four cards, Merge on each.** The first went alone, the next three as one
   group ("Running all tests, together with #918 and #919"); main went to the
   tested commit in one step, each pull request merged by its own commit, each
   card Done with a note naming the others.
   ![the group](factory/runs/issue-1053-check-group-2.png)
2. **Stop on the middle one of a group.** It stayed in Review ("Stopped, as you
   asked"), the other two started again together and merged.
   ![after Stop](factory/runs/issue-1053-check-stop.png)
3. **A group with a red card, German, 390 px.** "Rot zusammen mit …", then each
   alone; the two good ones merged; the red one was stopped before an agent
   fixed it. Nothing wider than the screen, no console errors.
   ![together](factory/runs/issue-1053-check-de-together.png)
   ![red](factory/runs/issue-1053-check-de-red.png)
4. **A group of two in Italian.** "Eseguo tutti i test, insieme a #929".
   ![Italian](factory/runs/issue-1053-check-it-together.png)
5. **Parts by hand and through the push hook's command** (`verify`,
   `verify --pushed`) on a scratch project: build, lint and types started at
   once, tests after build, both red parts named with their output.

Not tried: merging a group on real GitHub, a new product from a starter run end
to end, timing and reliability of Kobble's full check (load 20 to 25 here).
