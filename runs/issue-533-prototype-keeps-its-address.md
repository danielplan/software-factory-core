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

## Result (feature check)

Checked by a checker that did not build it. The card changes the server only
(the prototype mode's start, the launcher's lookup of what runs in a folder,
Doodle's `prototype` tool); no screen, no new words.

**Could not click through:** the main flow (the factory restarting in the
middle of Doodle's turn, then Doodle's `address` act) needs a real Doodle turn
and a prototype copy with a vite server; the demo copy has neither. It was
checked through the tests and the pages around it, never through a prototype
opening in the browser.

### How to try it

On a factory with a prototype running: restart the factory mid-turn and start
the prototype again; it opens at its address, with no "port already in use".
Doodle can also call the `prototype` tool with `action: address` and the
address it found.

### Journeys

1. **A restart, then a start of the same variant adopts the server.** Ran
   `prototype-address.test.ts`: "a start after a restart adopts the server that
   runs from the version's copy" passes (the run shows its url, state running).
2. **A start that fails.** Same file: "a start that fails ends with a problem,
   never with no address" passes. Read the end-of-start code in `mode.ts`: a
   start ending with code 0 and no url now ends `failed` with a problem.
3. **Doodle sets an address.** Same file: a server from the variant's copy
   updates the card; another folder's program, a non-local address
   (`https://example.com`) and one nothing serves are refused with why; the tool
   answers where it opens or why not. All 4 tests pass; with the other
   prototype tests, 80 of 80 pass.
4. **The pages around it still work.** Opened Home and Explorations on the demo
   server: they load, every request answers 200.
   ![Home](factory/runs/issue-533-home.png)
   ![Explorations](factory/runs/issue-533-explorations.png)
   Console: 2 errors on every page, a `<button>` inside a `<button>` in
   Sprocket's "Ask anything" bar (see Later; not in this branch's changes).

### Not checked

- A real prototype restart and a real `address` call (see above). Windows (no
  lsof; the start works as before).

### Fixed while checking

Nothing.

### Later

- Console error on every page: `<button>` nested in `<button>` (the face's
  "Meet Sprocket and the team" button inside the "Ask anything" button in
  `SprocketAsk`). Not from this card.
- The card says a failed start sets `startProblem`; the builder sets
  `state: failed` and `problem` instead, with a reason (see Decisions). A
  sound choice, but the owner should know.

## Knowledge base

- New lessons page `docs/reference/lessons/running-prototypes.md` (the trap, how
  whose-program-is-on-a-port is asked, testing with a real server, two test and
  commit traps), listed in the lessons index; the feature page
  `docs/reference/features/prototype-address.md` was written in the build.
- For the factory core: this run is in the core itself, so nothing further.
