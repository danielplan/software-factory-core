# Lessons about tests side by side

[Knowledge base](../../index.md) · [Lessons](../index.md)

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
- **A whole check with its parts side by side leaves the tests less of the
  computer.** With three other parts beside them, and other cards' checks
  running, tests that wait for work to settle ran out of their ten seconds.
  Keep: Kobble's `verify:all` runs one part beside the tests, and the wait for
  work to settle is the tests' one long limit
  ([card 1053](../../../factory/runs/issue-1053-faster-merging.md)).
- **Shares of a computer-wide thing run out when several cards are built at
  once.** Each test file holds a few copy places; there were only twelve
  shares for the whole computer, and a full run failed in whole files with "No
  free copy places". Keep: a share is as small as the tests need, so the runs
  of several cards fit side by side, and a test file waits for one when all are
  taken (`scripts/test-ports.ts`)
  ([card 1028](../../../factory/runs/issue-1028-shared-memory.md),
  [card 1030](../../../factory/runs/issue-1030.md),
  [card 1017](../../../factory/runs/issue-1017.md),
  [card 1091](../../../factory/runs/issue-1091.md)).
- **A wait counted in rounds is a time limit, and a short one.** The builder's
  tests waited 400 × 25 ms for the work to settle, others 5 seconds: enough
  alone, but with other cards testing at once (load near 30 on 12 cores) many
  failed with "The work did not settle", and the flow drawing's last test with
  them, as their arrows were never walked. Keep: a test that waits for something
  that will happen uses `until` (`builder-waits.ts` for the builder,
  `waiting.ts` otherwise), with one limit, generous and under the test's own
  ([card 1036](../../../factory/runs/issue-1036-kit-and-journeys.md)).
- **Words said while a kobold still answers join that turn**, with that turn's
  instructions. A test that started a turn and at once pressed on failed only on
  a busy computer. Keep: wait for the turn to end before the next press
  ([card 1053](../../../factory/runs/issue-1053-faster-merging.md)).
- **A test file that fails with no failed test may be Node aborting.** The run
  says `test failed` at `1:1`; `coredumpctl list` showed `node` stopped by
  SIGABRT in `uv__epoll_ctl_flush`, in two different files on one day (Node
  24.24.0). The file passed when run again. Keep: look at the core dumps before
  looking for a bug in the test
  ([card 1053](../../../factory/runs/issue-1053-faster-merging.md)).
- **A smaller run before a merge saves next to nothing here.** Played over 28
  recorded merges, the tests reaching a card's or main's changes were 69 to 86
  of 100, and every merge changed something all tests stand on. Keep: run all
  tests before a merge; look again only when the server's parts import each
  other less
  ([decision 1163](../../decisions/1163-tests-run-where-they-find-something.md)).
- **Node aborting in a test file happens with four tests at once too.** Seen
  again (SIGABRT in `uv__epoll_ctl_flush`) with four and with nine at once.
  Keep: it is Node's, not the number at once; the factory runs that file again
  alone, for a card and in its own upgrade
  ([card 1219](../../../factory/runs/issue-1219.md)).
- **Node's abort in `uv__epoll_ctl_flush` cannot be switched off.** libuv
  hands epoll changes to Linux through io_uring; ten crash dumps (26 to 28
  December) all show the hand-over worked and one change then came back with
  an error libuv does not expect. Why is not known. `UV_USE_IO_URING=0` does
  not reach this path (the rings stay, counted in `/proc/self/fd`), Node has
  no option for it, and no newer Node 24 or libuv had changed the code. Keep:
  don't set a switch for it; look again when a newer Node brings a newer libuv
  ([card 1219](../../../factory/runs/issue-1219.md)).
  alone.
- **A small look at the whole computer, asked everywhere, was half the work.**
  `lsof` looks through everything every program has open: about a quarter of a
  second of processor time. It ran after each test file and after every step
  of the builder, 22 times in one test of three cards merged together. Without
  it that test takes 5.3 s of processor time instead of 11.1 (28 December
  2026, 12 cores). Keep: `programFolders` (`program-folders.ts`) reads `/proc`
  on Linux; only macOS asks `lsof`.
- **Memory runs out before the cores do.** Lint holds the types of the whole
  project: 4 GB, or 7 on two threads. Three cards' lints at once, beside their
  tests, filled 32 GB and the swap; Linux ended one of them, and with it all of
  Kobble and four cards' work (28 December 2026). Keep: lint uses one thread
  and takes turns when memory is short (`scripts/lint.mjs`), the merge run's
  first. On Linux, a service
  with `OOMPolicy=continue` loses only the program that was ended.
- **On a Mac, Node's free memory is not what a program can get.**
  `os.freemem()` leaves out what macOS gives back on demand: it said 1.1 GB
  while 65% of 24 GB was free. Below 1.5 GB test files run one at a time, so
  four runs shared one core and each took up to an hour, the computer half idle
  (28 December 2026). Keep: ask `availableMemory` (`free-memory.ts` in the
  core), never `freemem`.
- **Time is not power.** A test file that took 97 s in a busy run took 6 s for
  each of its tests alone: it had waited for a core. Keep: measure the
  processor time of the file with all it starts (its cgroup's `cpu.stat`), not
  how long it took.
