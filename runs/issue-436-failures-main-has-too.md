# Failures that main has too are checked once on main (card #436)

## Request

[Card #436](https://github.com/danielplan/software-factory-core/issues/436),
agreed plan on the card. Two cards built at the same time no longer each
spend about 20 minutes on the same failing checks that neither caused
(#393). #405 told fix-checks to fix main's failures in a commit of their own;
this card adds the mechanism: the factory itself checks main once.

## Plan and what was built

- **When a check fails** (`builder/checks.ts`, `checkOnce`): the outcome now
  carries each check's `results`; `pastMainFailures` (`builder/main-fails.ts`)
  looks at the failed ones. A check qualifies when the files its failing lines
  name (`failingFiles`: the failing lines, two after, the line before when it
  is only a path; names inside the copy given from its top) are not files the
  card changed.
- **Main runs it once**: the check (its full command) runs on
  `origin/<base>`'s commit in a copy of main of its own
  (`tmpdir()/kobble-main-<hash of the copy>`, a git worktree, moved to the
  newest commit, its packages kept), with this copy's `env` (ports, test
  data), shared packages built there, in the checks' turn. The answer
  (`ok`, failing files, shown output) is kept per commit and check in
  `tmpdir()/kobble-main-checks` (`builder/main-result.ts`; `KOBBLE_MAIN_CHECKS`
  moves it, the tests do). The first card that asks claims it (a file with its
  process id, taken over when that process is gone); the others poll for the
  answer: they wait for one run.
- **The card goes on** when main fails the check and every file the card's
  failure names is also named by main's: the check is taken out of the
  outcome and the activity says "Main fails this check too; left for the main
  card: <check> (card #N)". Otherwise the failure stays the card's.
- **The main card**: made by the card that ran main's check (once per commit):
  a comment on the open card titled "Main fails <check>", else a new one with
  that title (backlog, for the owner). Not filed when main's failure names no
  file (an install problem, say) or when the run could not be set up (not
  kept; nothing is taken for main's failure).
- `checks.ts` grew past its line limit, so the library, extension, knowledge
  reports moved to `builder/check-reports.ts` and `touches` to `touches.ts`
  (their tests import from the new file).
- `fix-checks` skill: no longer fixes main's failures in the card; it says the
  factory carries them past. Feature page `factory-checks.md` says how it
  works.
- No migration: nothing in a company's files changes; the skills are written
  by the upgrade as always.

## Decisions on the way (cheap to change)

- Files named, not output lines, decide whether a failure is the same: lines
  carry counts and times that differ between runs.
- A failure that names no file never goes past: the factory cannot say it is
  not the card's.
- The answer lives in the computer's temporary folder like the checks' turn
  and the copies' places (one factory or several on a computer share it).
- Polling every second for the file; a card never waits on a dead claim.

## Tests

- `packages/server/test/main-fails.test.ts`: a failure main has too lets the
  card through and files one main card; a second card at the same time reuses
  the result (one run, one card); a newer main commit comments on the open
  card; a changed file, a check main passes and a different failure stay the
  card's; the files a failure names.
- Neighbours run: recheck, library, extension-guides, knowledge-shape,
  builder, builder-lines. Not run here: the whole suite (the factory's).

## Refactor review

- Reviewed `main-fails.ts`, `main-result.ts` and the hook in `checkOnce`
  against the card and their one caller. Responsibilities are split cleanly
  (reading the failure, the shared answer, the main run, telling the owner);
  no new abstraction was worth adding.
- Small changes, no new behaviour: the failing-line pattern is shared with
  `check-report.ts` (it was written twice), the failing files of each check
  are read once instead of twice, and `pastMainFailures` lost its loop to
  `leftForMain` (the complexity limit).
- Later: the main card is filed in the backlog; if owners want it in To do so
  it gets built, that is a setting for them to ask for. A failure whose lines
  name no file never goes past main; test tools that print no file would need
  their own reader.

## Learnings

- `docs/reference/lessons/working-on-the-core.md`: two lessons (compare by file
  names; the claim file and the test traps).
- Suggestion for the factory core: none, this is the core.

## Not checked

- A real run on a real main (the worktree's `npm ci` and a 20-minute suite):
  the test fakes the run in main's copy but uses real git for it.

## Result (check-feature)

Checked by a checker that did not build it, against the card's plan (no
prototype; the feature has no screen, only the card's activity line and the
cards it files).

- **Built**: when a card's checks fail in files it did not change, the same
  check runs once on `origin/<base>`'s commit; a failure main has too, in the
  same files, is carried past with "Main fails this check too; left for the
  main card: <check> (card #N)", and one "Main fails <check>" card is filed
  (or the open one gets a comment). The answer is kept per main commit and
  check and shared by every card on the computer.
- **Tried**:
  - `main-fails.test.ts` (7 tests) passes: let through and one main card
    filed; a second card at the same time reuses the result; a newer commit
    comments on the open card; a changed file, a check main passes and a
    different failure stay the card's.
  - The shared answer across **two real processes**: started half a second
    apart, only the first ran the check, the second printed the waiting line
    and got the same answer; a claim left by a process that no longer exists
    was taken over and the check ran once.
  - `failingFiles` on real-looking output of the node test runner (a
    `file://` location inside the copy) and of eslint (path on the line
    before): both give the file from the copy's top; an error naming no file
    (a refused connection) gives none, so it stays the card's.
  - Type check of the server passes; recheck, library-check and builder tests
    pass.
- **Not tried live** (as the builder said): a real 20-minute suite on a real
  main, with the worktree's install. The activity wording and the filed
  card's text come from the tests' fakes of the cards and shell.
- **Screenshots**: none; nothing the feature changes is on a screen.
- **Fixed while checking**: nothing.

### Later

- Files, not single tests, decide "the same failure": a card that adds a
  second failing test in a file main already fails in is carried past
  together with main's. Accepted in the plan's design; naming the failing
  tests would be the next step if it bites.
- Answers and claims in the temporary folder are never swept (one small file
  per main commit and check).
