# Lessons from running prototypes

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit with the servers of running prototypes, and how do we test them?

- **The factory restarts, the prototype's server does not.** A prototype's
  server is a program of its own: when the factory updates itself mid-turn it
  stays up, while the factory forgets what ran (runs are kept in memory only).
  The next start then fought its own server for the port and ended
  `running` with no address, which the page cannot open. Keep: a start first
  looks for a server running inside the prototype's copy and adopts it, and a
  start that ends without an address is `failed` with its reason, never
  `running` with none ([its page](../features/prototype-address.md), run
  `runs/issue-533-prototype-keeps-its-address.md`).
- **Whose program is on a port is asked of the folder it runs in.** Another
  copy of the project uses the same ports, so a port that answers proves
  nothing. Keep: ask `lsof` for the program's folder (`portsRunningIn`,
  `runsHere` in `packages/launcher/src/listener.ts`); adopt only a program
  inside the copy, never one around it (a program in a parent folder is not
  the prototype's).
- **Test it with a real server.** `lsof` reads the real listener, so the test
  starts a small `node` http server with its `cwd` in the copy's folder (a
  subfolder too) and in another copy's folder, and asserts which one is taken;
  no stand-in can show it.
- **A throwing function is not a promise.** `assert.rejects(mode.setAddress())`
  never sees a refusal thrown at once; use `assert.throws(() => …)`. Lint also
  refuses an `http://` address of another computer in a test (use `https://`);
  the local one is fine.
- **A hook that refuses a commit can look like a commit that went through.**
  Cutting the hook's output to its last lines hid "docs … longer than
  before" and the commit was not made; check `git log` after committing. A
  page already over its limit may not grow: put a new fact on a page of its
  own and link it.
- **A prototype that polls a version cannot see a restart that keeps it.** The
  shared world started again at version 1, so a switch on an unchanged world
  looked like no change and the frames kept old data. Keep: the version only
  counts up (`ExplorationWorlds.start`), and a pick also tells the board
  (`situations.switches`, the frames' `key`, `switch-reload.ts`) to load each
  frame again; polling is for other devices. Every way of picking a
  situation (the frame, Doodle's `change_world`) goes through `switchTo`, run
  `runs/issue-571-situation-switch-shows-new-data.md`.
- **A world's times move with the clock.** A test that starts a situation
  twice and compares whole tables fails on `created_at`; compare row ids.
- **Doodle changes a copy's files in any turn, not only when it asks for the
  prototype.** Keeping only the prototypes the `prototype` tool started left a
  chat change to a known copy uncommitted, and the hand-off removed the copy
  with it. Keep: a turn's end looks at every copy of the exploration
  (`keysWithChanges`), a hand-off keeps what is left and rewrites the card
  before anything is handed off, and a copy with changes its branch lacks is
  never removed ([decision 0091](../../decisions/0091-prototype-changes-are-kept-every-turn-and-the-card-follows.md),
  run `runs/issue-594-prototype-changes-kept.md`).
- **`removeIdeaCopies` is async.** It asks git about each copy, so a caller or
  a test that does not `await` it passes or fails by timing; lint's
  no-floating-promises finds the ones left.
- **`lsof` ends with 1 and a complete list.** It does when a program it was
  asked about has just ended, so on a busy computer the launcher saw nothing
  running in a copy and started a second server. Keep: take what `lsof` listed
  when it ends with 1 (`listener.test.ts`,
  [card 861](../../../factory/runs/issue-861-checks-leave-scratch-out.md)).
- **What leaves the board still has to be stopped.** `remove` asked to stop a
  prototype and then saved the board; the stop runs later, looked the prototype
  up there, failed, and the error was swallowed. Keep: what stops a thing uses
  what was kept when it started (`broughtUp` in `prototypes/mode.ts`), and a
  test takes it off the board first
  ([card 878](../../../factory/runs/issue-890-first-build-under-878.md)).
- **A turn that closes its exploration still ends.** What follows the turn
  would commit the copy, make it again and start it. Keep: `finishTurn` lets go
  of a dropped exploration's builds (same card).
