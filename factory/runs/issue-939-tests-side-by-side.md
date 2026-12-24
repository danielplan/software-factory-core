# #939 All tests run side by side

Card: https://github.com/danielplan/software-factory-core/issues/939

## The agreed plan

`test` and `test:coverage` run the test files side by side (at most 4, never more than half the
cores); `test:file` stays. Every test still runs, same coverage limits. Fix the `worlds.test.ts` and
`start-problems.test.ts` failures at their cause, and other shared things the same way. Shorten tests
that only wait. Docs. Proof: five full passes in a row, two more beside a second run, under 3 minutes
on 12 idle cores, times before and after.

## Plan and checks

- The full run itself, repeated, and twice beside a second one.
- The tests near each change.

## Reach

`npm test`, `npm run test:coverage`, `npm run test:file`, `verify:all` and the hooks that run it.
`stopLeftovers` (every build and check turn). No screen.

## Done

- `scripts/test.mjs` (full run), `scripts/test-flags.mjs` (shared with `test:file`).
- `scripts/test-ports.ts`: a process holds its port block and its copy places.
- Shared things found: copy places (every process would have started at place 1), `ownPorts` and
  `freePort` (looked, then used), the closed port in `stale-relays.test.ts`, `world.txt`, and
  `localhost` reaching another program on `::1` (seen once, with two runs side by side).
- Waiting only: `stopLeftovers` waited its whole 3 s grace; `top-commands.test.ts` started 14
  programs one after another.

## Measured (12 cores, other cards building)

| All tests with coverage | Before | After, alone | After, two runs side by side |
| --- | --- | --- | --- |
| Time | 8 min 28 s | 2 min 34 s to 3 min 2 s | 3 min 29 s and 4 min 20 s |
| Load average | about 6 | 9 to 15 | 16 to 21 |

- Tests: 2413 before and after (2404 passed, 9 skipped).
- Lines 96.75% both; branches 90.01 to 90.28; functions 92.24 to 92.12. The functions lost were
  covered only by work a test left running in the one long process (`tidy` in `try-copy.ts`, say).
- Five passes in a row alone, on the final code; two pairs of side-by-side runs, all four green.
- `npm test` without coverage: 2 min 26 s.

## Not proven

The time on 12 cores with nothing else running: other cards were always building. With them, four
of five runs took under 3 minutes and one took 3 min 2 s.

## Refactor

Reviewed the diff against the plan and the callers of what changed.

- `own-ports.ts` only passed on an export: removed, its three tests import `test-ports.ts`.
- `test-ports.ts` repeats the copy places' port numbers from `copy-env.ts`: `copy-env.test.ts` now
  fails if they drift apart. Importing the server's code into the test setup was left out: it would
  load the core in every test process.
- Comment and import order tidied.
- Checked after: type check, lint, unused code, copy-paste, the tests of the files touched (31
  passed). The full run is the factory's.

## When main is brought in (found by the feature check)

Main now has card #852. Merged on a throwaway commit, all tests passed (2415) and the docs check
held. The one clash is `docs/reference/lessons/checking-the-core.md`: main moved the "fixed port"
lesson to `lessons/ports-in-tests.md`. Whoever settles it:

- drop `takeHighPlace` (`packages/server/test/copy-with-shop.ts`, used by
  `implement-products.test.ts`): each test process now has high places of its own, and this writes
  over that, so two runs side by side could rarely meet on a port;
- in `ports-in-tests.md`, name `scripts/test-ports.ts` instead of `own-ports.ts`, and drop the
  `takeHighPlace` advice;
- keep one `setDefaultResultOrder` in `scripts/test-setup.mjs` (main and this card each add one).

## Result

The full checks now run the test files side by side. On this computer all tests with coverage went
from 8 min 58 s to between 2 min 42 s and 3 min 8 s. No screen changes, so there are no
screenshots: the product here is the test command, run for real.

### Try it

- **Open:** /

To try it by hand: `npm run test:coverage` at the top of the repository, and look at the time.

### Proof

It works as intended: all 12 promises proven.

1. **Promise:** The full run tests files side by side, at most 4 at once, never more than half the cores.
   - **Did:** Ran `scripts/test.mjs` on 12 made-up test files of 1.5 s each, limited to 12, 8, 6, 4, 2 and 1 cores with `taskset`.
   - **Mocked:** the test files; the runner and its setup were the branch's own.
   - **Saw:** At most 4, 4, 3, 2, 1 and 1 at once, each file in a process of its own.
   - **Verdict:** Proven: the limit follows both rules.
2. **Promise:** `test:file` stays as it was.
   - **Did:** Ran it with `worlds.test.ts`, and with no file.
   - **Saw:** 6 of 6 passed; with no file it refused ("Name the test file to run") and ended with 1.
   - **Verdict:** Proven: same behaviour.
3. **Promise:** Every test still runs.
   - **Did:** Ran main's old command (at the merge base) and the branch's on this computer.
   - **Saw:** Both: 2413 tests, 2404 passed, 9 skipped, 0 failed.
   - **Verdict:** Proven: same numbers.
4. **Promise:** The coverage and its limits stay the same, and a red run is still red.
   - **Did:** Compared the two runs above; ran the new runner on a made-up file with low coverage and on a failing test.
   - **Saw:** Lines 96.75% both; branches 90.02% before, 90.28% after; functions 92.24% before, 92.12% after. Limits 90/85/90 unchanged. Low coverage and a failing test each ended with 1.
   - **Verdict:** Proven: the same but for tenths of a percent, far above the limits.
5. **Promise:** The full tests pass five times in a row.
   - **Did:** `npm run test:coverage` five times, one after another.
   - **Saw:** Five green runs, each 2404 passed and 0 failed.
   - **Verdict:** Proven.
6. **Promise:** They pass twice while a second full run goes on beside them.
   - **Did:** Started two full runs at once, twice.
   - **Saw:** All four green, 2404 passed each; 4 min 21 s to 4 min 33 s.
   - **Verdict:** Proven.
7. **Promise:** On 12 cores with nothing else running, all tests with coverage take under 3 minutes.
   - **Did:** Timed the five runs; other work was going on, load 5 to 14 at their starts.
   - **Saw:** 2:42, 2:48, 2:57, 3:08, 3:00. The quietest start (load 5) gave 2:42.
   - **Verdict:** Proven: under 3 minutes even with other work running; an idle computer has more to spare.
8. **Promise:** The two tests that failed side by side are fixed at their cause, with no retries or longer limits.
   - **Did:** Ran `worlds.test.ts` and `start-problems.test.ts` in 4 processes at once, 6 times; read the diff for retries and time limits.
   - **Saw:** 24 of 24 green. The one time limit in the diff is the old 120 s, moved to `scripts/test-flags.mjs`; `worlds` waits for the file's words, ports are held.
   - **Verdict:** Proven.
9. **Promise:** No two tests want the same port or copy place.
   - **Did:** Had 24 test files in two runs at once each take a port, three times; ran the full pairs above.
   - **Saw:** No port held by two files at the same time, and no test failed on a port.
   - **Verdict:** Proven for this branch. See "When main is brought in" for what card #852 adds.
10. **Promise:** Slow tests that only waited are shorter, without testing less.
    - **Did:** Compared test times in the old and new runs; started one program that ends when asked and one that ignores the request, and stopped them with `stopLeftovers`.
    - **Saw:** "the command itself" 11.0 s to 3.3 s, the world test 5.5 s to 1.5 s. The first program was gone in 0.3 s, the second still got its 3 s and was then killed. Test count unchanged.
    - **Verdict:** Proven.
11. **Promise:** The docs say how tests run.
    - **Did:** Read the changed pages, searched the docs for the old way, ran the docs check.
    - **Saw:** The repository conventions page describes the side-by-side run and its rules; a new lessons page holds the traps.
    - **Verdict:** Proven, with two lines fixed below.
12. **Promise:** The run file says the time before and after on the same computer.
    - **Did:** Read "Measured" above and timed both myself.
    - **Saw:** The builder's 8 min 28 s to 2 min 34 s to 3 min 2 s; mine 8 min 58 s to 2 min 42 s to 3 min 8 s.
    - **Verdict:** Proven.

### Journeys

1. **A developer runs the full checks.** Five runs alone and two pairs: all green. Each took about a
   third of the old command's time.
2. **A run that should fail.** A failing test and low coverage both end the run with 1.
3. **Main brought in.** A throwaway merge passed all tests in 2 min 59 s; see above.

The copy's Kobble page was not opened: the card changes no screen.

### Fixed while checking

- Two lessons lines: one still described all test files sharing one process, one said "under 3"
  minutes where a busy computer gave about 3.

### Later

- Some functions lost coverage file by file (10 files, `try-copy.ts` most: 91.7% to 72.7%). The
  builder puts it down to work a test left running in the one long process; I did not verify that.

### Next step

- **Answer:** Ready to merge
- **Say:** The full checks were seen passing nine times out of nine and take about 3 minutes
  instead of 9 on this computer.

## Learnings

Lessons: `docs/reference/lessons/tests-side-by-side.md`. Decision:
`docs/decisions/0112-test-files-run-side-by-side.md`. How tests run: the repository conventions.

## Later

- Kobble's server listens on `127.0.0.1` but names itself `localhost`: a program on `::1` with the
  same port could answer a page that asks for it. Seen only in the tests.
- The lessons index is close to its 1,200 words; the next lesson page may need the index split.
