# Lessons about tests side by side

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit running test files side by side, and what do we keep doing?

- **Looking whether a port is free does not make it yours.** Another process
  can take it between the look and the use; this is the likely cause of a test
  that failed once beside other runs. Keep:
  hold it by listening on something (the block's own mark) for as long as the
  process runs
  ([card 939](../../../factory/runs/issue-939-tests-side-by-side.md)).
- **A test can cover code only by accident.** In one long process, work a test
  left running most likely went on during the next tests and was counted as
  covered: with a process per file, a few functions lost their cover
  (`tidy` in `try-copy.ts`). Keep: when a line matters, a test of its own
  reaches it
  ([card 939](../../../factory/runs/issue-939-tests-side-by-side.md)).
- **`localhost` is two addresses.** A server on `127.0.0.1` and a stranger on
  `::1` can hold the same port number, and `localhost` tries `::1` first
  (tried with two small servers). Most likely why a test once got "Invalid
  request", which Kobble does not say; what answered was not seen. A 406
  "Not Acceptable: Client must accept …" is likely a tool server answering in
  Kobble's place; it once took a card back out of main. Keep: the tests try
  IPv4 first (`scripts/test-setup.mjs`)
  ([card 939](../../../factory/runs/issue-939-tests-side-by-side.md),
  [card 890](../../../factory/runs/issue-890-drop-again.md)).
- **The time limit is per test, not per file.** With a process per file, a
  file whose tests together take longer than `--test-timeout` still passes.
  Keep: a slow file is not stopped as a whole; look at its single tests
  ([card 939](../../../factory/runs/issue-939-tests-side-by-side.md)).
- **Shares of a computer-wide thing run out when several cards are built at
  once.** Each test file holds a few copy places; there were only twelve
  shares for the whole computer, and a full run failed in whole files with "No
  free copy places". Keep: a share is as small as the tests need, so the runs
  of several cards fit side by side (`scripts/test-ports.ts`)
  ([card 1028](../../../factory/runs/issue-1028-shared-memory.md)).
- **A wait counted in rounds is a time limit, and a short one.** The builder's
  tests waited 400 × 25 ms for the work to settle: enough alone, but with other
  cards testing at once (load near 30 on 12 cores) many failed with "The work
  did not settle", and the flow drawing's last test with them, as their arrows
  were never walked. Keep: wait with `until` (`builder-waits.ts`), whose limit
  is a generous time under the test's own.
