# Again: tests clean up their own temp folders

## Request

[Card #893](https://github.com/danielplan/software-factory-core/issues/893):
build [#874](issue-874-tests-clean-up-temp.md) again so that main passes. It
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
