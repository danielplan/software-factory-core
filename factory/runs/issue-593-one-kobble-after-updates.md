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

## Result (feature check)

Built: a supervisor process (the one started in the window) that starts
Kobble as a worker over IPC and starts the next worker on a restart; the
GitHub relay stopped as a whole process group; leftover relays and old
Kobbles of the same folder and port cleared on start. No screens or words
change (the card says "No new words"); the diff touches no dashboard file.

How to try it: run `software-factory --port <p>` and look at `ps`: one
supervisor with one worker child (and one relay per project once GitHub is
on); Ctrl+C or closing the window ends all of them.

### Journeys

1. **A person starts Kobble in a window.** Steps: real `software-factory .
--port 20251 --no-open --local` in a fresh project with its own
   `SOFTWARE_FACTORY_HOME`. Happened: `ps` showed exactly two processes, the
   supervisor and a worker whose parent is the supervisor; the page answered
   HTTP 200; the log held the two usual lines. No errors.
2. **A person presses Ctrl+C / closes the window.** Steps: SIGINT, and
   separately SIGTERM, to the supervisor. Happened: worker and supervisor
   both gone within 4 s, port freed, nothing left in `ps`.
3. **The supervisor is killed hard (SIGKILL).** Happened: the worker saw the
   channel close, stopped and ended; no process and no listener left.
4. **Three updates in a row.** Run by the tests, not live (a real update
   needs a published release): `supervisor.test.ts` restarts three times and
   finds one worker, a child of the supervisor, each time; a worker ending
   without a restart message ends the supervisor with its code.
5. **The relay stops completely.** By the tests: `relay-stop.test.ts` (a fake
   `gh` that starts a helper, also one that ignores SIGINT: the group is gone,
   the second after the 3 s kill) and `stale-relays.test.ts` /
   `old-kobbles.test.ts` (a relay on a closed port, or with the system as
   parent, is stopped; a live one, another repository's and the process's own
   chain are left alone). All 12 tests pass.
6. **In reach, not in the card: Kobble's page.** Opened the page against the
   factory's server: Home loads with its board and sidebar, nothing changed.
   ![the page after the change](factory/runs/issue-593-page-still-works.png)
   Console shows a "<button> cannot be a descendant of <button>" hydration
   warning in the Sprocket dock; it is in code this branch does not touch
   (see Later).

### Not checked

- A real self-update (needs a published release) and a real `gh webhook
forward` relay (needs a signed-in `gh`): both covered by the tests only.
  By hand once, as the card says: after two self-updates `ps` should show one
  supervisor, one worker and one relay per project.
- The run file's decision stands: after an update from an older Kobble, the
  older chain in that window stays until the window ends.

### Fixed while checking

Nothing needed changing.

### Later

- The Sprocket dock puts a button inside a button (`SprocketAsk` with the
  `Face` button), a React hydration warning on every page load.

Knowledge base: lesson added (docs/reference/lessons/leaving-nothing-running.md).
