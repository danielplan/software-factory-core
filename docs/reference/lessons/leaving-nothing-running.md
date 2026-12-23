# Lessons from processes Kobble starts

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps did we hit in making Kobble's restarts and its GitHub relay leave nothing behind, and what do we keep doing because of them?

Run: `factory/runs/issue-593-one-kobble-after-updates.md`.
How it works: [after an update](../features/after-an-update.md).

- **A restart that waits for its child adds a process every time.** Each
  update started the next Kobble as a child and kept the old one alive until
  the child ended, so a day of updates left a chain of idle processes (10 seen,
  about 420 MB). Keep: the process started in the window is a supervisor
  (`packages/server/src/supervisor.ts`); a restart is a worker that sends
  `{ restart, env }` over its channel and ends. The supervisor reads the
  message and the channel's close together, because the message must be read
  before the exit counts.
- **Stopping a program stops only that program.** `gh webhook forward` runs
  the `gh-webhook` extension as a process of its own; a SIGINT to `gh` left it
  forwarding, and an orphan sent every event twice. Keep: a relay is spawned
  `detached` (its own process group), stopped with `process.kill(-pid, …)`,
  killed outright after a few seconds, and killed again when Kobble itself
  ends (`packages/server/src/github-cli.ts`). Windows has no groups: it is
  not detached there.
- **A sweep of leftovers must not stop what the window runs on.** An update
  from an older Kobble starts the new one as a child of the old chain; stopping
  those parents would hand the terminal back to the shell and Ctrl+C would no
  longer reach Kobble. Keep: every sweep leaves this process, everything above
  it and everything it started (`itsOwn` in
  `packages/server/src/processes.ts`). The older chain of that one window waits
  for the window to end; later updates add nothing.
- **A closed port is not the only sign of a stale relay.** The orphan of the
  15 Dec incident pointed at a port that was alive. Keep: a relay is also stale
  when its parent is process 1 (nothing started it any more). A system that
  gives orphans to another reaper (some Linux setups) is caught only by the
  closed port.
- **Test programs by name with `argv0`.** The sweeps match `gh webhook forward`
  in `ps` output; a test starts node with `argv0: "gh"` so it is listed under
  that name. `ps` and `lsof` are started by full path (the lint rule against
  programs found on PATH), and the tests wait with `test/waiting.ts`.

- **Two packages declaring one command left a restart to npm.** The
  workspace's server and the release both declared `software-factory`, so
  `npx software-factory` here was the source or the release by what npm
  linked last, and Kobble's own factory ran main and came back on it after
  every merge. Keep: `software-factory` is only the release, the source has
  its own command (`software-factory-source`), and a test fails if the
  workspace declares the first
  ([decision 0097](../../decisions/0097-kobbles-own-factory-runs-the-release-it-pins.md)).
- **What one Kobble remembers does not hold another back.** A prototype of
  Kobble built real cards in the same working copies, and switched a branch
  under a running session. Keep: what must be single across Kobbles is a file
  on disk, held for the whole job (`builder/job-claims.ts`), given back when
  taking it throws, and counted only while its process lives and keeps
  touching it ([card 694](../../../factory/runs/issue-694-one-session-at-a-time.md)).
- **A branch that is on main may never have had work.** A card stuck before
  its first commit is level with main. Keep: "done already" needs a tip off
  main's first-parent line, or changes main already holds, and no revert of
  it (`packages/core/src/copies/on-main.ts`).
- **The board's work keeps a job's lines only when someone listens.** Without
  `onActivity`, `BoardWork` records no steps, so a test that waits for a line
  waits for ever. Keep: give it one in such a test.
