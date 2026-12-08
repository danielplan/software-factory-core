# Keep the prototype setup working (card #246)

## Request

[Card #246](https://github.com/danielplan/software-factory-core/issues/246),
filed by the factory itself (decision 0055): the project names no demo every
prototype starts from (`prototype.demo`), and a prototype started from main
must open signed in, on a page behind the sign-in, and show in the board.

## What I found

- `prototype.start` and `prototype.demo` (`examples/acme`) are already in
  `factory/factory.json` since "The demo every prototype starts from is named
  and kept": the card was filed against an older main.
- Kobble's own page has no sign-in and sends no `X-Frame-Options` or
  `frame-ancestors`, so "signed in on every page" and "shown in the board"
  hold already (`inTheWay` answers null on a running prototype).
- A real fault stopped it: started with `scripts/kobble-prototype.mjs`, the
  prototype's server crashed at once. It runs on the demo project (a copy of
  `examples/acme`), which has no prototype setup and no board, so
  `checkSetup` wanted to file the upkeep card, and asking for the board
  (`cards()`) threw "No board is connected yet" synchronously, outside the
  `.catch`. The page never answered; the start gave up after two minutes.

## Done

- `prototype-upkeep.ts`: `upkeepOf` asks for the board inside the promise,
  so a missing board is swallowed like any other failure to file the card.
  Test: `prototype-upkeep.test.ts` ("a project with no board connected does
  not stop the factory"), written first and seen failing.
- Tried it for real: the start printed `FACTORY_URL=…`, the page answered 200
  with no sign-in redirect and no frame header, and `inTheWay` found nothing.

## Not done

Nothing in the plan is left. No screen changed, so no screenshots.

## Refactor review

Reviewed the diff against its purpose and callers. `upkeepOf` is the only
place that asks for the board to file the upkeep card; both its callers
(`checkSetup` and the start-up path in `prototypes.ts`) go through it, so one
fix covers both. No other `cards()` call in the explorations extension is
made outside error handling for this purpose. No library covers this (a
promise chain is the platform's own way). Nothing worth changing; no code
touched in this step.

## Result

Checked by a checker that did not build it, in the running product.

- **Built:** the prototype's server no longer stops when it runs on a project
  with no board connected (`upkeepOf` asks for the board inside the promise).
  The card's other asks (`prototype.start`, `prototype.demo`, no sign-in,
  no frame rule) were already in main; Kobble's own page has no sign-in and
  no frame header.
- **How to try it:** `FACTORY_PROJECT=$PWD FACTORY_COPY=$PWD node scripts/kobble-prototype.mjs`;
  it prints `FACTORY_URL=http://127.0.0.1:<port>/#signals` within a few
  seconds, and the page opens on Signals, with no sign-in on the way.
- **Seen:** the start printed the address; the page and `/api/kobble/signals`
  answered 200; no `X-Frame-Options` or `Content-Security-Policy` header; the
  Explorations page opened too; no errors in the browser's console; the
  server was still answering after the page was used and its log had no
  crash. The upkeep tests pass (5 of 5).

![The prototype opens signed in on Signals](./issue-246-prototype-signals.png)

## Not checked

- Showing in the board's frame: only that no frame header is sent (the
  board's frame itself was not opened).
- A prototype of a company's product: only Kobble's own.

## Later

- The card's "demo named" part is satisfied by `examples/acme`, which a
  company's own project will have to name for itself; nothing to do here.

## Learnings

- Trap: Kobble's prototype server runs on a copy of `examples/acme`, which
  has no board and no prototype setup, so everything it does at start that
  needs a board (the upkeep card) must fail quietly. Written in
  `docs/reference/features/prototypes.md`.
- To see a start problem, run `scripts/kobble-prototype.mjs` with
  `FACTORY_PROJECT` and `FACTORY_COPY` set to the copy and read its output:
  the server's crash is printed there, while the script only says the page
  did not answer.

Knowledge base: the trap is in the prototypes page; nothing for the core's
lessons, since it is specific to Kobble's own prototype.
