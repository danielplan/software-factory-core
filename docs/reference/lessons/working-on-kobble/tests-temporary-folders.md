# Lessons about the tests' temporary folders

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Lessons](../index.md)

**Type:** Reference · Answers: which traps have we hit with the folders tests make, and what do we keep doing?

- **`/tmp` can run out of files with space to spare.** On Linux it had no free
  inodes at a third full, and a copy's server did not start (`ENOSPC`, at
  `mkdtemp`). Tests' temporary folders are the likely cause, not a proven one.
  Keep: check `df -i /tmp`. A test run now removes its own folder, but a
  branch without that change still fills it. When it is full, set `TMPDIR` to a
  new folder outside every project (`mktemp -d -p ~/.cache`), and remove that
  folder afterwards
  ([card 759](../../../../factory/runs/issue-759-search-tool-refuses-copy.md)).
- **Many files in one `npm run test:file` are slow and fill the folder.** It
  runs them all in one process, which removes its temporary folder only at the
  end; about 108 of the server's files took over 10 minutes, and `/tmp` had no
  free inodes afterwards. Keep: name only the few files near the change; for
  all of them use `npm test`, where each file has a process and a folder of its
  own.
- **The tests filled the computer's temporary folder.** Test files made
  folders and left them, about 387,000 items in 20 days. Keep: a test need
  not remove what it makes under `os.tmpdir()`, which
  `scripts/test-setup.mjs` points at the test process's own folder; a path written by
  hand (`/tmp`) is outside it. To see what a run leaves, give it a new empty
  folder as `TMPDIR`: other runs fill the computer's own meanwhile, and npm
  adds `node-compile-cache`
  ([card 874](../../../../factory/runs/issue-893-tests-clean-up-temp-first-try.md)).
- **A run that fails in its closing check can still exit 0.** When the `after`
  hook in `scripts/test-setup.mjs` throws (programs left running) in a run of
  one process, the run prints the error and passes. Keep: read the output, and
  judge such a test by what it prints, not by the exit code
  ([card 874](../../../../factory/runs/issue-893-tests-clean-up-temp-first-try.md)).
- **The test runner's own process does not load `--import`.** With test files
  side by side, only each file's process runs `scripts/test-setup.mjs` (seen on
  Node 24), so there is no one folder for a whole run. Keep: what must happen
  once per run belongs in `scripts/test.mjs`
  ([card 893](../../../../factory/runs/issue-893-tests-clean-up-temp-again.md)).
- **A temporary folder reached through a link fails two tests.**
  `codex.test.ts` and `copy-remade.test.ts` failed with one, on main too;
  macOS's own is reached that way, and nothing was run there. Keep: compare
  folders by their real paths
  ([card 893](../../../../factory/runs/issue-893-tests-clean-up-temp-again.md)).
- **A full Chromium does not start in a long temporary folder.** It makes a
  socket there, and the run's folder inside the factory's own made the path too
  long. Keep: a test that starts one gives it a short folder of the computer's
  and removes it (`packages/server/test/shot-names.test.ts`); run such a test
  with a long `TMPDIR` too
  ([card 893](../../../../factory/runs/issue-893-tests-clean-up-temp-again.md)).
