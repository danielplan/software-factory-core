# Card #593: A self-update replaces Kobble and leaves nothing behind

Card: https://github.com/danielplan/software-factory-core/issues/593

## Plan and checks

1. **Supervisor and worker** (`src/supervisor.ts`, `bin/command.ts`,
   `bin/run-factory.ts`). The process started in the window supervises; the
   factory runs as a worker with an IPC channel. A restart: the worker stops
   its hub, sends `{ restart, env }` and ends; the supervisor starts the next
   worker with that env. A worker that ends without it ends the supervisor
   with its code; SIGINT/SIGTERM/SIGHUP stop the worker first. A worker whose
   supervisor is gone stops too. Check: `supervisor.test.ts` (three restarts,
   one worker alive and a child of the supervisor; exit code carried).
2. **The relay stops as a group** (`github-cli.ts`). `gh webhook forward`
   runs detached, in its own process group; stop sends SIGINT to the group
   and SIGKILL after 3 seconds; a group still alive when Kobble ends is
   killed on exit. Check: `relay-stop.test.ts` (fake `gh` that starts a
   helper, also one that ignores SIGINT).
3. **Leftovers cleared on start.** Before a project's relay starts
   (`Signals.start` through `Cli.clearRelays`, `relay-leftovers.ts`): a relay
   for the same repository (or organisation) that this process did not start,
   whose `--url` nobody answers, or whose parent is the system, is stopped.
   When the hub listens (`HubStart.clearOld`, `old-kobbles.ts`): other Kobbles
   of the same folder and port are stopped. Checks: `stale-relays.test.ts`,
   `old-kobbles.test.ts`.

## Reach

- `again` is used by the hub's and the headless factory's restart (both in
  `run-factory.ts`).
- `realCli` users: only the GitHub add-on. `Cli.clearRelays` is optional, so
  test stand-ins are unchanged.
- `running.json` keeps the worker's pid (as before the process that serves).

## Decisions

- The sweep never stops what started this process (its ancestors) or what it
  started. After an update from an older Kobble, the older chain in that same
  window is therefore left until the window ends (stopping it would hand the
  window's terminal back to the shell); later updates add nothing.
- A relay is "orphaned" when its parent is process 1 (a system that gives
  orphans to another reaper, as some Linux setups do, is not caught by that
  but is by the closed port).
- Not run: a real self-update by hand (needs a published release); the
  supervisor, restart and stop were run by the tests and by a started
  `software-factory --port` (one supervisor, one worker, SIGTERM ends both).

## Refactor

Reviewed the supervisor, the relay stop and both sweeps against their callers.
Changed: `old-kobbles.ts` filtered the candidates twice (a separate exported
`oldKobbles` repeated the filter); it now filters once. No behaviour change;
`old-kobbles.test.ts`, `supervisor.test.ts`, type check, lint and knip pass.
Left as is: the small `alive`/`signal` helpers are shared through
`processes.ts`; the relay's process group stays in `github-cli.ts` (its only
user).

## Later

- `jobs.ts` is one line over the lint limit on main (not from this card).
