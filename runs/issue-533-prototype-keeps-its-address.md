# A prototype keeps its address when the factory restarts mid-turn (card #533)

## Request

[Card #533](https://github.com/danielplan/software-factory-core/issues/533):
after the factory restarts in the middle of Doodle's turn, a prototype's start
failed ("port already in use") while its server still answered, and the run
stayed `running` with no address, so the page could not open it.

## Plan and checks

- A start of a version whose server already runs from its copy adopts it
  (address, state running), no second server. Unit: `prototype-address.test.ts`.
- A start that ends with no address (exit 0 without `FACTORY_URL`, or a
  failure) ends `failed` with a problem, never `running` with `url: null`. Unit.
- Doodle's `prototype` tool `address` act: only a local address
  (127.0.0.1, localhost) served by a program running from the prototype's own
  copy; anything else refused with why. Unit (mode and tool).

## Done

- `launcher/src/listener.ts`: `portsRunningIn(folder)` (one lsof for the
  listeners, one for their folders; strictly inside the folder); the launcher
  index now exports it and `runsHere`.
- `server/src/prototypes/adopt.ts`: `runningFrom` (first answering port from
  the copy) and `localAddress` (the checks of the address act, with `runsHere`).
- `prototypes/mode.ts`: `start` adopts before launching (not `startOver`: its
  data must be made again); `setAddress`; a start that ended without an
  address is `failed`. `trial` moved to `mode-trial.ts` (the file limit).
- Tool: `prototype` action `address` (`prototype-tool.ts`, `prototype-acts.ts`,
  `makers.ts`, `routes.ts`, `address.ts: addressSet`).
- Docs: `docs/reference/features/prototypes.md`, `guides/exploration-prototype.md`.

## Decisions

- The card says a failed start "sets `startProblem`". Setting it would hide the
  card's "Doesn't start: …" with Show more and Try again, and drop the
  prototype from what Doodle is told does not start (`notStartingIn`), so a
  failed start sets `state: failed`, `problem` and `output` instead, and ends
  "starting" (`start: null`). Say so on the card if `startProblem` was meant.
- Adoption looks only for programs inside the copy's folder (stricter than
  `runsHere`, which also takes one around it): it is a guess, and a program
  in a parent folder must not be taken. The address act uses `runsHere` as the
  card says.
- The card's "ready" is the run state `running`.

## Not checked

- Not tried in a browser: nothing on the page changed (no new words). Not
  tried on Windows (no lsof there: no adoption, a start works as before).
- The full `verify` was left to the factory. `check:borders:server` has 5
  violations in `environment/` that are not from this card.

## Refactor review

- Reviewed the whole diff against the card: `adopt.ts`, `mode.ts` (`start`,
  `bringUp`, `setAddress`, the end of a start), `mode-trial.ts`, the launcher's
  `portsRunningIn`, the tool path (`prototype-tool.ts` → `prototype-acts.ts` →
  `makers.ts` → `routes.ts` → `address.ts`), and the callers of `PrototypeMode.start`
  (`starting-up.ts`, the keeper) and of `trial`.
- Responsibilities sit where they change: lsof lookups in the launcher, what a
  server's address may be in `adopt.ts`, the board check in `address.ts`, the
  tool only dispatches. `trial` moved out unchanged in behaviour. Nothing repeats a
  rule, no library covers the lsof lookups, and no change was worth making.
- Checked again: the prototype tests (55 pass), type check and lint pass.

## Later

- An adopted server is not a child of the factory, so `stop` and the keeper's idle
  stop end it only through the project's `prototype.stop` command (without one it keeps
  running, and the next start adopts it again).
- `setAddress` on a run whose own start command is still running leaves that
  command in place; if it then ends badly it marks the run failed.
