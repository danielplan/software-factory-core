# Again: tests clean up their own temp folders

## Request

[Card #893](https://github.com/danielplan/software-factory-core/issues/893):
build [#874](issue-893-tests-clean-up-temp-first-try.md) again so that main passes. It
was taken back out after main failed on `prototype-address.test.ts`.

## Why main failed

The test saw no port running in the copy. `portsRunningIn` then threw away
`lsof`'s whole answer when it ended with 1 (a listed program had just ended).
[Card #861](issue-861-checks-leave-scratch-out.md) fixed that after the
revert (f60eb1c4), and met the same test failing under load. So this is the
likely cause; the macOS run itself was not repeated.

## Plan and checks

- #874's setup and test brought back, fitted to #939: test files now run side
  by side, each a process of its own that loads `scripts/test-setup.mjs` (the
  runner's own process does not). So each test process has its own folder and
  removes it, where #874 had one for the whole run.
- `test-temp-folder.test.ts` has one more case: files side by side.

### Reach

As #874: every test command loads the setup; `leftRunning` looks under
`os.tmpdir()`; `test-ports.ts` writes its place marks into a folder that is
now inside the process's folder.

## Status

done

## Result

- The five temp folder tests: failed on main's setup, pass now.
- 147 tests of the launcher, core setup, copies, setup and prototype starts,
  four files at once, into an empty stand-in folder: none failed, nothing left.
- `prototype-address.test.ts` 12 times at once: none failed.
- Type check, lint, docs check.
- Not run here: the whole suite (the factory's), macOS, Windows.

## Refactor

Reviewed the setup file, its test and who relies on them. Tidied: the setup
file's opening comment is at the top again, the IPv4 rule is set once (main
had it twice), and the test builds its stand-in folder in one place. The
setup stays one file, as in #874.

## Feature check

### Proof

Not proven: promise 2.

1. **Promise:** The test that made main fail (the restarted prototype) passes.
   - **Did:** Ran it with the temporary folder and lsof tests twice, then again in runs of 58 test files, four at a time, one of them with a second run beside it.
   - **Saw:** "after a restart the prototype is taken up at the address its start gave" passed both times on its own (12 of 12 tests), and the big runs had no failures (240 tests, 238 passed, 2 skipped).
   - **Verdict:** Proven: on this Linux computer, also while other tests run beside it.
2. **Promise:** Main passes its checks on your Mac, where it failed last time.
   - **Did:** There is no Mac here. Ran the tests with a long temporary folder reached through a link, the way macOS has it.
   - **Mocked:** only the shape of the macOS temporary folder; not macOS itself or its tools.
   - **Saw:** The 58 files passed. The whole set of tests was not run here: the factory runs it before anything is pushed, on this Linux computer.
   - **Verdict:** Not proven: nothing was run on macOS.
   - **Look at:** The checks of this card's version on your Mac.
   - **Try it:** On your Mac, take the branch factory/issue-893 and run `npm run verify:all` once.
   - **Should see:** It ends with no failing test.
3. **Promise:** Each test process has a temporary folder of its own, and what its tests and programs make goes in it.
   - **Did:** Watched a stand-in temporary folder during a run of 58 test files.
   - **Mocked:** a new folder stood in for the computer's temporary folder.
   - **Saw:** 53 different folders named `kobtest-<number>-…` were seen over the run, and nothing else appeared beside them. The temporary folder test shows a program started by a test using the same folder.
   - **Verdict:** Proven.
4. **Promise:** After a run that passes and after one that fails, nothing new is left.
   - **Did:** Ran 58 files (passing) and 60 files (two tests failing), and the temporary folder test's passing and failing runs. Ran the same 58 files with main's setup to compare.
   - **Saw:** With this change the temporary folder held nothing new after each run. With main's setup about 70,700 files and folders were left after each.
   - **Verdict:** Proven.
5. **Promise:** A run stopped or killed halfway leaves folders that the next run removes.
   - **Did:** Stopped a run of 58 files after 8 seconds with Ctrl-C, another with SIGTERM, a third with SIGKILL, then ran one test file.
   - **Saw:** Each stop left the folders of the test files then running (4). The one next run removed all of them.
   - **Verdict:** Proven: with files side by side, up to four folders wait for the next run, not one.
6. **Promise:** Two runs at the same time do not remove each other's folders.
   - **Did:** Started a second run 4 seconds after a first one, into the same temporary folder.
   - **Saw:** The first run had no failures. The second had two, which also happen on main with a linked temporary folder and not with a plain one (see Later). Nothing was left.
   - **Verdict:** Proven.
7. **Promise:** Nothing else in the temporary folder is touched.
   - **Did:** Put look-alikes in the stand-in folder first: `kobtest-notes-893` with a file in it, a folder with a name one letter too long, a file and a link named like a run's folder, and an unrelated folder.
   - **Saw:** All were still there after all the runs, the file's words unchanged.
   - **Verdict:** Proven.
8. **Promise:** The tests take no noticeably longer.
   - **Did:** Ran the 58 files three times with main's setup and three times with this one, taking turns.
   - **Saw:** Main: 35.5, 33.8 and 32.1 seconds. This change: 33.3, 33.5 and 32.8 seconds.
   - **Verdict:** Proven: no difference beyond the usual spread.

### Journeys

1. **Someone runs many tests at once, then two such runs.** As promises 1, 3, 4 and 6.
2. **A run is stopped or killed.** As promise 5.
3. **Coverage.** A run of the launcher and prototype address tests with coverage
   printed its report, had no failures and left nothing.

The change is only to the tests, their setup and the docs, so there is no screen
to open and there are no screenshots.

### Feature check limited

No Mac.

- The checks on macOS: take the branch factory/issue-893 on your Mac and run
  `npm run verify:all`; no test should fail.

### How to try it

Note what is in the temporary folder, run `npm test`, and look again: no
`kobtest-` folder of the run is left.

### Try it

- **Open:** /

### Later

- `codex.test.ts` and `copy-remade.test.ts` fail when the temporary folder is
  reached through a link, on main's setup too.
- Ctrl-C leaves the folders of the files then running until the next run.
- Not tried on Windows.

### Next step

- **Answer:** Try this first
- **Say:** Cleaning up was seen working on Linux, but last time the checks failed only on your Mac, and nothing was run on a Mac. If they fail there again, this change has to be taken out once more.

## Learnings

In `docs/reference/lessons/`: the runner's process loads no setup and a linked
temporary folder fails two tests (`tests-temporary-folders.md`); a change taken
out of main has to be reverted back, not merged again
(`the-builder-and-its-checks.md`).

## Checks before the pull request, round 1

- `shot-names.test.ts` failed: Chromium's socket path was too long inside the
  run's folder (the factory's `TMPDIR` is already long). Reproduced with a
  `TMPDIR` of 43 characters. The test now gives its browser a short folder.
- #874's record renamed after this card (`…-first-try.md`).
