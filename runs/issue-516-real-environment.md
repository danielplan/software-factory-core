# Every factory tests in a real environment it keeps working (card #516)

## Request

[Card #516](https://github.com/danielplan/software-factory-core/issues/516).
Bugs slip through because tests run on made-up values in hand-built temporary
folders (#514: sketches refused in every product with a quoted font; each
part's tests passed alone). Every factory keeps one real environment of its
product (the prototype setup's demo, decision 0055), keeps it working, and
tests that cross parts run in it. Kobble's own is `examples/acme`.

The agreed plan is on the card.

## Decisions (made while building, cheap to change)

- **Acme in the repository holds only what is acme's own; the environment is
  made by laying the kits' starters under the products** (`makeEnvironment`,
  `packages/server/src/environment/make.ts`). A product's files are the
  starter's, acme's own files (product.json, theme, BLUEPRINT, world) win.
  So acme follows its kits by construction; a drift check fails when an acme
  file shadows a starter file that is not on its list of own files.
- **Starting the products in tests**: Shop starts with the repository's own
  installed packages (the page follows the same kit), so verify needs no
  install. Orders needs its own packages and a database: it is not started in tests
  (it has no real feature module yet, only the starter and the demo world);
  `check-world.mjs` keeps its world honest. A separate start command was not
  built.
- **Recordings** are JSON in `packages/server/test/recorded/`, with a recorder
  and a privacy check. No real run could be recorded from this session (no AI
  here): the first recording is marked as written from the tool's shape.

## Plan and checks (stages)

1. `makeEnvironment` + products from starters + drift check.
2. `inEnvironment()` test helper.
3. Drawing → board test with acme's quoted fonts.
4. Acme's records made rich (board, signals, explorations, personas, runs).
5. Pages load on acme; Shop answers.
6. Signal → Sieve → card; exploration → hand-off → board; prototype start;
   Doodle replay.
7. Verify fails when acme is broken (test breaking it on purpose).
8. README command, decision record, docs, skills, setup summary.

## Handoff

All eight stages are built and committed. The acme-related tests (128 files,
741 tests) pass.

- Stage 1-2: `makeEnvironment`, `openEnvironment`, `checkEnvironment`, `inEnvironment()`.
- Stage 3: drawing -> board test found two real bugs, both fixed: core
  `designTokens` kept quote marks (board refused the sketch) and the sketch's
  look reader missed the starter's `src/theme.css`.
- Stage 4-5: acme is rich (cards 41-53 in every stage, signals S-0004..S-0011,
  explorations X-4/X-5, runs); every page is read through the server routes.
- Stage 6: signal -> Sieve -> card, exploration -> hand-off -> board,
  prototype start, Doodle replay.
- Stage 7: `environment-check.test.ts` breaks acme on purpose three ways.
- Stage 8: `npm run acme`, decision 0083, features/environment.md, lessons,
  `implement` and `plan` skills, kits' conventions, setup-coach guide.

Not done, said in the pull request: the one recording is written from the
tool's shape (no real AI here); Orders is not started in any test; the setup
summary names the environment only through the setup-coach guide (README and
setup.md are over their size limits); Signals, Explorations, Settings and
System were checked through server routes, not on screen (Home and Factory were).

## Refactor review

Reviewed the environment code (make, open, check), `inEnvironment()`, the
recorder and the scripts against their callers. One duplicate found and fixed:
the demo server (`kobble-demo-server.mjs`) and its stand-in board script made
their own project, git home and board file, which `openEnvironment` does; both
now start from `make-environment.ts`, so the feature check's demo project is
the same environment (products made whole from their starters), and the
stand-in script only adds its four paused cards. No behaviour added.
Checks: stand-in-board, environment and environment-check tests, typecheck,
deadcode (only the old `RunState`).
Later: Orders is still not started in any test; recordings are still only
the one written from the tool's shape.

## Feature check (round 1)

A checker that did not build it, using Kobble's page on the demo project made from Acme.

### Journeys

1. **A person wants to see Kobble working on Acme (Home).** Opened the page: Home showed Acme's waiting work (reviews, two agreed/open explorations, 7 new signals), counts and the Done tile. Requests all 200.
   ![Home on Acme](factory/runs/issue-516-check-home.png)
2. **A person wants to sort what came in (Signals).** Sidebar → Signals: 7 new signals from the Backlog and from people (idea, request, bug, feedback), dates spread over two weeks, "Go through them" offered.
   ![Signals on Acme](factory/runs/issue-516-check-signals.png)
3. **A person wants to open an exploration (Explorations).** Sidebar → Explorations: two being explored, one waiting, one handed off and one dropped. Opened "The basket is empty…": its drawing (idea, choice, two prototypes, diagram, note), the conversation and "Hand off B" all show.
   ![Explorations on Acme](factory/runs/issue-516-check-explorations.png)
   ![An exploration open](factory/runs/issue-516-check-exploration-open.png)
   The two prototype cards said "It started, but did not say where" (see Fixed while checking).
4. **A person wants to see the board (Factory).** Sidebar → Factory: cards in To do, Building (the stand-in board's paused ones), Review and Done.
   ![Factory on Acme](factory/runs/issue-516-check-factory.png)
5. **A person wants to start Acme's product (System, Settings).** System shows Orders service → Shop; Settings loads (Connections: "This computer"). Clicked Start on the Shop: it started Orders first. **After 2 minutes Orders still showed "Starting" and the Shop "Waiting for Orders service"; Stop all and Stop on Orders did not answer.** See the change list.
   ![System, still starting](factory/runs/issue-516-check-orders-start.png)
   ![Settings on Acme](factory/runs/issue-516-check-settings.png)

Console on every page: the same two errors (a `<button>` inside a `<button>` in the Sprocket dock's face, `SprocketAsk`). That code is not in this branch's diff (nothing under `packages/dashboard` changed): not this card's.

Not checked: Testing, Releases and Personas pages (not named by the card); the Doodle turn and the hand-off on screen (they need the AI, which this copy has no stand-in for; they are covered by the replay and hand-off tests, which pass).

### Fixed while checking

- `scripts/make-environment.ts` left the project's sibling folders (`<project>-prototypes`, `<project>-factory-copies`) from an earlier make. A second `npm run acme` (or demo start) then found prototype copies of a project that was gone (their git link broken, half-empty `shop/`) and started those. It now removes them with the project.
- `examples/acme/prototype-start.mjs` exited with 0 when the Shop's app ended on its own, so a prototype that crashed showed "It started, but did not say where" instead of failing. It now exits with the app's code.
- Checks: environment, environment-start, environment-check, stand-in-board tests pass.

### Change list (back to implementing)

1. **Acme's Orders service never starts and runs on a computer without Docker, so the System page cannot start Acme's product** (the card: "Shop and Orders … start and run", "Kobble starts on Acme and every page works on it (… System …)").
   - Steps: `npm run acme` (or the feature check's demo) → System → Start on the Shop.
   - Happened: Orders (the real nestjs-backend starter) listens on 3000 but its `/health` answers only once Postgres (`DATABASE_URL`, compose on port 55432) answers; the launcher waits for that health forever, Orders stays "Starting", the Shop "Waiting for Orders service", and Stop all / Stop did not answer while the start was pending (I stopped the two processes by their ids).
   - Wanted: Acme's Orders reaches "Running" with no database or Docker on the computer, so the Shop starts behind it (for example `commands.start` in `examples/acme/orders/product.json` starts the made-up world's pretend backend with a `/health`, or a database kept in memory), and a test that starts Orders the way the launcher does and sees it answer (the card's "Acme's Shop and Orders start and answer"; the run file says Orders is started in no test).
   - Evidence: `factory/runs/issue-516-check-orders-start.png`.
2. **Not asked for here, but seen:** the Stop buttons not answering while a start is pending is the launcher's own behaviour (not changed by this branch); see Noticed.

### Later / Noticed

- Stop all and a part's Stop do nothing while the start is still waiting for the part to answer (launcher).
- The nested `<button>` console error in the Sprocket dock's face.

## Back from the check: Orders did not start

Orders' `start` was the kit's real one, which waits for Postgres. Acme's
`orders/product.json` now starts `pretend-orders.mjs` (`/health` and the world's
tables, no packages, no database), so Orders reaches Running and the Shop's wait
ends. `environment-orders.test.ts` starts it with the real launcher and the
part the kit makes of the product; it fails with the old command (checked).
The packages step (npm install in orders) is left out of that test (network).

## Feature check (round 2)

The change asked for is made: Acme's Orders now starts with no Docker and no database.

### Journeys (again)

5. **A person wants to start Acme's product (System).** Opened System, pressed Start all. Orders reached Running in under 20 seconds and `http://127.0.0.1:3000/health` answered `{"status":"ok"}`, `/api/products` gave the world's products. Pressing Stop on Orders stopped it (no program left, both parts "stopped"). The Shop did not start in this copy: it showed a Problem card, "Address 5173 is used by a program from another folder … Stop it there, then press Try again", because another project on this computer holds the kit's default port 5173. The message is the product's own and says what to do; the Shop's own start is covered by `environment-start.test.ts`, which passes (it picks a free port).
   ![System with Orders running](factory/runs/issue-516-check-system-running.png)
   No new console errors (the two nested-button errors of round 1 only).

- Tests: environment-orders (new), environment, environment-check, environment-start: 8 of 8 pass.

Not tried on screen: the Shop running behind Orders, because of port 5173 held by another program here.

### Later

- Acme's parts use the kits' default ports (Orders 3000, Shop 5173), so on a computer where another project holds them the System page shows that program in a Problem card; a port of their own for the demo would avoid it.
- Stop does not answer while a start is still waiting for a part (launcher, not this branch).
- The nested `<button>` console error in the Sprocket dock's face (not this branch).
