# Checks and fix attempts wait for room on the disk

Card: https://github.com/danielplan/software-factory-core/issues/871

## The agreed plan

- Before checks and fix attempts, including checks on main and before merging,
  the factory tidies unused copies if space is below the 10 GB limit.
- If space is still short, the card waits and carries on by itself, keeping its
  work.
- If checks fail and the disk has become too full meanwhile, the card waits and
  runs them again; the failure doesn't count or go to an agent.
- The card's message says it is waiting for room to carry on, not only to make
  a copy.

## Reach

- `BuildLine.checks` (`build-line.ts`), `checkOnce` (`checks.ts`), the run on
  main (`main-fails.ts`), merge on green (`merge-on-green.ts`, `hand-over.ts`).
- `diskFullPause` text (`disk-pause.ts`): the card note. The page's
  `disk-full` words are already general, so they stay.
- `stoppedAtStep` and `pullRequestLeftBy` (`build-runs.ts`): where a paused
  card goes on, for every kind of pause.

## Plan and checks

1. `packages/server/test/disk-wait-checks.test.ts`: full before the checks,
   full during them, tidying frees room, before merging, main after merging.
2. `main-fails.test.ts`: main is not run on a full disk, and nothing is kept.
3. `docs/reference/features/disk-room.md`.

## Notes

- A fix attempt follows red checks at once, so the look after a red check is
  also the look before the fix. A wait there is at the `checks` step; a wait at
  a fixer step would have made the next job run Implement again.
- Found while testing: a second wait, at `take`, hid where the card had stopped
  and Implement ran again. Runs that only waited at `take` or `sync` are now
  passed over.
- "Full meanwhile" is the free space at the moment the checks end. Sampling
  during the run would count a real failure as the disk's on any computer
  whose checks themselves dip below the limit.

## Refactor review

Reviewed the diff against the card and the callers of `withRoom`,
`mergeOnGreen` and `stoppedAtStep`, including the owner's Merge ask after a
disk wait (`askedToMerge` skips the factory's notes, so it still holds).

- The check of main after a merge had its own copy of the rerun rule: it now
  uses `withRoom`, with its own way of waiting.
- `hand-over.ts` and `merge-on-green.ts` take the disk fields' types from
  `Disk` instead of declaring them again.

Type check, lint, knip, duplicates and the nearby tests pass.

## Result

Before a card's checks, its merge and the checks of main, the factory now looks
at the disk again. With too little room, the card waits, keeps its work and
carries on by itself. A check that failed because the disk filled does not count
and goes to no agent.

**Try it:** fill the disk below 10 GB while a card is being built. The card shows
"Paused: There is not enough room on the disk". Free the room, and it carries on.

**How it was checked.** Real demo cards (#912 to #915) built by the real AI in
this copy. The short disk was real: the demo's folder of copies was pointed at a
3 GB memory disk, and back. A small check script in the demo project filled it
at chosen moments. Nothing of the card's own code was replaced.

### Proof

It works as intended: all 8 promises proven.

1. **Promise:** A disk that is short before the checks: they do not run and the card waits.
   - **Did:** Moved #913 to To do and made the disk short while Implement ran.
   - **Mocked:** a 3 GB memory disk under the demo's folder of copies.
   - **Saw:** The card stopped at "Run the checks", "Paused: There is not enough room on the disk". The check script had not run.
     ![Full before the checks](factory/runs/issue-871-full-before-checks.png)
   - **Verdict:** Proven: paused, with no check run until the room was back.

2. **Promise:** With the disk short, the factory first tidies copies nobody uses.
   - **Did:** Planted an unused prototype copy, last touched three hours earlier, on the short disk. Card #914 then met the short disk before merging.
   - **Mocked:** the planted copy and the 3 GB memory disk.
   - **Saw:** The copy was gone from the folder and from `git worktree list`, and the card's comment said "It tidied the copies nobody uses and there is still too little".
   - **Verdict:** Proven: the unused copy was removed, and the card waited because the room was still short.

3. **Promise:** A check that fails as the disk fills does not count: no fix agent, the card waits.
   - **Did:** Let #912's check script fill the disk and fail on its first run.
   - **Mocked:** the failing check script and the memory disk.
   - **Saw:** "Paused" on the board and the card; no fix step ran.
     ![The board](factory/runs/issue-871-board-waiting.png)
     ![The card](factory/runs/issue-871-card-waiting.png)
   - **Verdict:** Proven: the card waited instead of sending an agent.

4. **Promise:** Once there is room the card carries on by itself, runs the checks again and keeps its work.
   - **Did:** Left #912 short past its first retry, then freed the disk and pressed nothing.
   - **Saw:** At the retry with the disk still short it waited on, with still one comment. After freeing, it went to "Run the checks" without Implement, passed and reached Review.
     ![Carried on](factory/runs/issue-871-carried-on.png)
   - **Verdict:** Proven: one run of Implement, two runs of the checks, no fix agent.

5. **Promise:** The check on main does not judge on a short disk: the card waits.
   - **Did:** On #915, made the card's check fail in a file it did not change, so the factory checked main, and filled the disk during that run.
   - **Mocked:** the failing check script and the memory disk.
   - **Saw:** "Paused: There is not enough room on the disk" at "Run the checks". After freeing and "Carry on now" the checks ran again.
     ![Waiting on the check of main](factory/runs/issue-871-main-check-waiting.png)
   - **Verdict:** Proven: nothing was blamed on the card and no card "Main fails" was filed.

6. **Promise:** A disk that is short before merging: the card waits, then merges without building again.
   - **Did:** With merge on green on, let #914's checks pass and leave the disk short.
   - **Mocked:** the memory disk. The code host is the demo's "This computer".
   - **Saw:** The history shows "Paused, it carries on by itself" at 10:58 and main had not moved. Once freed, it merged without running Implement again.
     ![The history of #914](factory/runs/issue-871-full-before-merge.png)
   - **Verdict:** Proven: merged only after the room was back. The "Session 1 of 3 done" line in that picture is the old wording, written before the fix below.

7. **Promise:** A disk that fills during the check of main after a merge: the card says it waits, and nothing is taken back out.
   - **Did:** Filled the disk during that check on #914 and #915, then freed it.
   - **Mocked:** the check script and the memory disk.
   - **Saw:** "Merged, waits for room on the disk to check main" in the history, then "Merged by itself" ten minutes later. The card is in Done and no revert is on main.
     ![Waiting, in the live view](factory/runs/issue-871-merged-waiting.png)
     ![The history](factory/runs/issue-871-merged-history.png)
     ![Done](factory/runs/issue-871-main-passes.png)
   - **Verdict:** Proven: after the fix listed below.

8. **Promise:** The card's message says it waits for room to carry on, not only to make a copy.
   - **Did:** Read #912's comment on the demo's board with `card show` (on GitHub it is a comment on the issue).
   - **Saw:** "Waiting for room on the disk: 3.0 GB is free, and Kobble needs 10.0 GB to carry on: to copy the code, install its packages and run its checks. … The factory carries on with this card by itself once there is room … what is done so far is kept."
   - **Verdict:** Proven: the message names carrying on and the checks.

### Journeys

1. **A check fills the disk (#912).** Waited, stayed quiet at the retry, carried on by itself, reached Review. Merged it with Merge.
2. **The disk is short before the checks (#913).** Waited; after "Carry on now" the checks ran. It waited in Review, as merge on green should: the demo's own feature check could not start a throwaway product.
3. **Merge on green (#914).** Waited before merging, merged, waited after the merge, finished in Done.
4. **Main checked for a failure (#915).** Waited on the check of main and again after the merge, finished in Done.

The only console errors were the page's live connection dropping when this
check restarted the server.

The demo's checks queued behind other cards' checks on this computer, at times
for more than half an hour.

### Fixed while checking

- The wait after a merge was written as a session note, so the card's history
  said "Session 1 of 3 done". It is now its own note, "Merged, waits for room on
  the disk to check main", in English, Italian and German, and the live view says
  it waits. Seen again on #915. The Italian and German words were not looked at
  on screen.

### Later

- A disk that fills and frees itself while the checks run is not noticed, and
  that failure counts as before.
- The card's history shows "Paused, it carries on by itself" without the text of
  the message; the reason is on the card's face.
- Between the time a pause ends and the next retry, the card reads "Building".

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** A card that runs out of disk space now waits and carries on by itself.
  All 8 points were seen working, with a small real disk standing in for a full one.

## Merged with main's #883

Main changed the end of the line while this card waited: merge on green and its
check of main after the merge are gone, and the merge is a step of its own.
This card's wait before merging, its wait after it and the `waiting-room` note
went with them, so promises 6 and 7 of the proof above describe code that is no
longer there. The checks before a merge, also those after main moved, are the
`checks` step, which waits for room (`checks-step.ts`,
`disk-wait-checks.test.ts`). The feature check did not look again.

## Later

- A job that goes on at `checks` after any pause skips Implement, and so has
  no description of its own for the pull request. This was so before the card;
  the disk wait makes it happen more often.
