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
