# Tests clean up their own temp folders

## Request

[Card #874](https://github.com/danielplan/software-factory-core/issues/874):
Kobble's own tests leave their temporary folders behind (about 387,000 items
on one computer after 20 days). The card holds the agreed plan.

## Plan and checks

- `scripts/test-setup.mjs` makes `kobtest-<pid>-XXXXXX` first and points
  `TMPDIR`, `TEMP` and `TMP` at it. It is removed in the process's `exit`
  event, so after every `after` hook, also when one failed or
  `--test-force-exit` ends the run. A start removes folders of that name whose
  process is gone. The four folders the setup made itself now go inside.
- Checks: `packages/server/test/test-temp-folder.test.ts` starts real test
  runs with a stand-in temporary folder.

### Reach

- Every `test`, `test:file` and `test:coverage` run loads the setup file, and
  so does the factory's check of a card.
- `leftRunning` looks for `setup-<pid>-…` under `os.tmpdir()`, now the run's
  folder: tried by a test.
- Programs the tests start inherit `TMPDIR`. One started with an environment
  of its own, or a path written as `/tmp`, is outside it (a full run showed
  none).

## Status

done

## Result

- Core, dashboard, kits, launcher, skills and knowledge base tests: 791, none
  failed. Server tests: 1551, none failed, 366 s. After each, the stand-in
  temporary folder held only `node-compile-cache`, which npm itself makes.
- Two core runs at the same time: both passed, nothing left.
- Coverage still reports with the run's folder, nothing left.
- The sweep reads a temporary folder of 408,000 entries in 0.3 s (1.3 s the
  first time).

Refactor: reviewed the setup file, its test and who relies on them (the three
test commands, `leftRunning`, `test/stage.ts`). Only the setup file's comments
changed. It stays one file, as the card asks, with no new library: Node's own
`mkdtempSync` and `rmSync` cover it.

## Later

- A failed `after` hook (programs left running) is printed but the run still
  exits 0, on main too.
- Folders left by earlier runs stay until the computer restarts: the plan says
  nothing else in the temporary folder is touched.

## Feature check

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** Each test run has one temporary folder of its own, and everything the tests and their programs make goes in it.
   - **Did:** Ran all the tests once with the computer's real temporary folder, then compared its contents before and after. A small test also printed the settings it was given.
   - **Saw:** At the end the run's folder `kobtest-98977-…` held 202,176 files and folders. No test factory with this run's number (`setup-98977-…`) was outside it. `TMPDIR`, `TEMP` and `TMP` all named the run's folder.
   - **Verdict:** Proven: what the run made was in its own folder, and it was removed with it.
2. **Promise:** After a full run, and after a run with a failing test, the temporary folder holds nothing new from the tests.
   - **Did:** The full run (2342 tests, 1 failed, so it was also a failing run). Then a run with a test that fails on purpose, in an empty stand-in folder.
   - **Mocked:** for the second run, a new folder stood in for the computer's temporary folder.
   - **Saw:** After the full run, no `kobtest-` folder of the run was left, and nothing new in `/tmp`. The other new entries in the real folder came from other test runs going on this computer at the same time (their `setup-<number>-…` names carry other programs' numbers). The failing run exited 1 and left the stand-in folder empty.
   - **Verdict:** Proven: both endings left nothing of their own.
3. **Promise:** A run killed halfway leaves one folder, and the next run removes it.
   - **Did:** Killed runs of the server tests halfway (SIGKILL), once in the real folder and once in the stand-in, then ran one test file. Also tried Ctrl-C and SIGTERM.
   - **Saw:** After SIGKILL exactly one folder was left (`kobtest-32230-…`, 7,024 things; `kobtest-48149-…`, 8,300 things). After the next run it was gone. After Ctrl-C and SIGTERM no folder was left at all.
   - **Verdict:** Proven.
4. **Promise:** Two runs at the same time both pass, and neither removes the other's folder.
   - **Did:** Started a second run 4 seconds after a first one and watched both folders until both ended.
   - **Saw:** Both folders were there while their runs went. The first run (274 tests) ended and took only its own; the second (301 tests) kept its folder for 7 more seconds until it ended. None failed, none left.
   - **Verdict:** Proven.
5. **Promise:** Nothing else in the computer's temporary folder is touched.
   - **Did:** Before the runs, put look-alikes in the real folder: `kobtest-notes-874`, a name with a longer ending, a file and a link named like a run's folder, and an unrelated folder.
   - **Saw:** All five were still there with their contents after all the runs. After the full run, no earlier entry was missing. I removed the five afterwards.
   - **Verdict:** Proven.
6. **Promise:** The full tests take no noticeably longer.
   - **Did:** Timed the two things the change adds during the full run: the start (with the search for old folders, in a folder of 408,000 entries) and the removal at the end.
   - **Saw:** 0.4 s at the start and 12.6 s at the end, in a run of 405 s (about 3 %). A full run of main was not timed beside it.
   - **Verdict:** Proven: about 13 seconds in almost 7 minutes.

The plan's other checks held too: a program left running is still found and
named, and no test failed over a real path or a long socket path.

### Journeys

1. **Someone runs all the tests.** One failure, in
   `exploration-chat-pictures.test.ts` (got status 406). It passed in 15 of 15
   runs on this branch and 15 of 15 with main's setup afterwards. The full run
   was done once, for this card's promises, although the board guide leaves
   full runs to the factory.
2. **A run fails, is killed, or is stopped.** As promises 2 and 3.
3. **Two runs at once.** As promise 4.

The card has no screen, so there are no screenshots and the page was not opened.

### How to try it

Note what is in the temporary folder (`ls $TMPDIR`), run `npm test`, and look
again: no `kobtest-` folder of the run is left.

### Try it

- **Open:** /

### Later

- Not tried on Windows (no Windows computer). `TEMP` and `TMP` are set.
- `exploration-chat-pictures.test.ts` fails now and then with status 406.
- A run that only leaves programs running still exits 0, as on main.
- Test runs of branches without this change still fill the folder, and what is
  already there stays until a restart.

### Next step

- **Answer:** Ready to merge
- **Say:** A full run, failing, killed and parallel runs were all tried: each cleaned up its own folder and nothing else. The full tests take about 13 seconds longer in almost 7 minutes.
