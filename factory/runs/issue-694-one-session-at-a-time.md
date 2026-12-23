# #694 One session at a time in a working copy

Card: https://github.com/danielplan/software-factory-core/issues/694

## The agreed plan

- Starting Kobble a second time on a project says it is already running, and where.
- A working copy takes one session at a time, even if an old Kobble is still closing. The next one waits.
- A card built before, whose work is all on main and has no new request, goes to Done without a session.
- Cards taken again also get the short "does main already fix it?" look, including at work merged from
  older pull requests. This look still uses a short session.

## Plan and checks

| Promise                                           | Check                                                        |
| ------------------------------------------------- | ------------------------------------------------------------ |
| second Kobble declines, says where                | `server/test/second-kobble.test.ts`                          |
| one session a copy and a card, across two Kobbles | `server/test/one-session.test.ts`                            |
| finished card goes to Done, no session            | `server/test/take-step.test.ts`, `core/test/on-main.test.ts` |
| retaken card gets the look                        | `server/test/main-check-step.test.ts`                        |

## Reach

- `keepRunning` / `running.json`: read by the `kobble` command and the hub's tidying (unchanged for them).
- Copies another Kobble claims are not emptied (`idle-copies.ts`); trying a bug out claims its copy.
- `BuildCopy` gained `workOnMain`.

## Done

- `app/start.ts`, `bin/run-factory.ts`, `owner/running.ts`: the startup guard.
- `builder/claims.ts`: claims on card and copy, taken by `jobs.ts` for the whole job.
- `builder/take-guards.ts` with `core/src/copies/on-main.ts`; `builder/main-check.ts` for retaken cards.
- Docs: `docs/reference/features/one-session.md`, main-check, the command, the blueprint, `check-main`.

## Notes

- A branch with no own commits never counts as "on main" (this card's own stuck first run is such a branch).
- Activity lines are only collected when `BoardWork` is given `onActivity` (tests must pass it).
- Not tried live: a second start from a terminal (auto mode refused to start one). The test starts two in
  one process.
- A Kobble older than this change takes no claims, so it is not held back.

## Refactor review

Read the diff against the card and the claim's callers. Three small changes, no new behaviour:

- The main-check cache (`builder/main-result.ts`) had a claim file of its own; it now uses `claims.ts`.
- `claimAll` and `claimForJob` give their claims back when they throw, instead of holding them while
  Kobble runs.
- `keptBeside` moved to `jobs-options.ts`, beside what else the jobs are given.

Type check, lint and size clean; the claim, main-check, idle-copy and builder tests pass (47 of 47).

## Result

One Kobble a project, one session at a time in a working copy, a finished card goes to Done with no
session, and a card taken again gets the short look at main.

### How to try it

Run `software-factory` in a project whose Kobble is already running: it says so, with the address, and
ends.

### Proof

It works as intended: all 6 promises proven.

The AI was the real one. The board, the cards and the demo project's "origin" are made up.

1. **Promise:** A second Kobble on a project does not start, and says it is already running and where.
   - **Did:** With the demo's Kobble running, ran `software-factory --no-open` in the demo project from a terminal.
   - **Saw:** "Kobble is already running on this project, at http://localhost:20099. Use that one, or stop it first." It ended (exit 1), and the running one stayed as it was.
   - **Verdict:** Proven: a real second start declined and named the page's address.
2. **Promise:** A Kobble that serves several projects says the same on a project another Kobble serves.
   - **Did:** Pressed Start on the stopped project Notes in the project switcher, then opened Notes.
   - **Mocked:** Notes' note of a running Kobble, pointing at a live program and port, in place of a second Kobble.
   - **Saw:** The switcher shows the start of the message (the line is short, so it is cut off). The project's page says "Notes could not start. Kobble is already running on this project, at http://localhost:20098. Use that one, or stop it first."
     ![declined in the switcher](factory/runs/issue-694-declined.png)
     ![declined on the project's page](factory/runs/issue-694-declined2.png)
   - **Verdict:** Proven: the reason and the address are on the project's page.
3. **Promise:** A working copy takes one session at a time, even if an old Kobble is still closing: the next one waits.
   - **Did:** Claimed the demo's build copy as another Kobble would, moved a card to To do and switched the builder on. Later restarted the server while the card waited.
   - **Mocked:** The other Kobble's claim (a file naming a live program).
   - **Saw:** The card said it was waiting, with no branch and no session. Once the holder of the claim was gone (the restart), the card was taken and built.
     ![waiting](factory/runs/issue-694-waiting.png)
   - **Verdict:** Proven: it waited, then ran.
4. **Promise:** Two sessions in one copy: only one runs, also during the check step.
   - **Did:** While the real builder was in the check step of a card (#909), started a second program that asks for the same copy with the branch's claim code.
   - **Mocked:** The second party is that program, not a second whole Kobble (the first refuses one, promise 1).
   - **Saw:** "still waiting for build after 8 s", with the card in `check-feature`.
     ![board while it builds](factory/runs/issue-694-check-step.png)
   - **Verdict:** Proven: the second did not get the copy.
5. **Promise:** A card built before, whose work is all on main with no new request, goes to Done without a session.
   - **Did:** The real builder built #909 to Review. Put its work on the demo's main squashed through another branch, then moved it to To do with no comment.
   - **Mocked:** The merge through another branch, in the demo's local repository.
   - **Saw:** #909 is in Done. Its run has only the `take` step, no new Claude session was made, and the card says all its work is on main already.
     ![Done](factory/runs/issue-694-done.png)
   - **Verdict:** Proven.
6. **Promise:** A card taken again gets the short look at main, also at work merged from older pull requests, and a fixed one builds nothing.
   - **Did:** #908 had been taken once. Merged a later fix on the demo's main as pull request #7 (a lower number than the card), then moved #908 to To do.
   - **Mocked:** The later fix and its merge, in the demo's local repository.
   - **Saw:** After the merge clash was settled, the look said "Card #6 already added “Thanks for reading.” as the final line of `README.md`" and built nothing.
     ![retaken card](factory/runs/issue-694-retaken.png)
   - **Verdict:** Proven, with the real AI.

### Fixed while checking

- The waiting line was cut off on the card before the word "waiting". It now starts with "Waiting for …".
- The look's message and its description in "How it builds" said "since this card was made"; they now say "made or first taken".

### Journeys

1. **A second start.** Terminal in the demo project; declined as above.
2. **A card waits, then is built.** Factory page, builder on, claim held, then freed. #908 stopped in
   Refactor because the demo project has no `.gitignore` (see Later), not because of this card.
3. **A retaken card and a finished card.** #908 and #909 as in promises 5 and 6.
4. **A project another Kobble serves.** Project switcher, Start, the project's page. The console shows
   503s for that project's language while it is not running.

Made in the demo project: cards #908 and #909, a `.gitignore`, two merges on its main, and its local
origin was rebuilt with them. The builder is switched off again.

### Later

- A project with no `.gitignore` gets its installed packages committed into a card's branch.
- A retaken card whose branch clashes with main spends a session on the clash before the short look.
- A card that goes to Done because its work is on main leaves its own pull request open.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** All six points were seen working: a second Kobble declines, one session works in a copy at a time, a finished card goes to Done with no session, and a card taken again is checked against main first.

## Main brought in (decision 0108)

Main gave every card a folder of its own and a claim on the code host, and took away the switched copies
and the emptying of idle ones. Settled:

- This card's claim moved to `builder/job-claims.ts` and claims the card only: two Kobbles on one computer
  share the code host claim, so it is still needed. `CardCopies.settle` leaves a card claimed here alone.
- `workOnMain` puts the card's saved work back first (`builder/card-copies.ts`), so it counts.
- The `idle-copies.ts` change went with the file. "Another card in the same copy waits" no longer exists.

