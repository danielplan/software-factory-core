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
