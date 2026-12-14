# Keep the prototype setup working (card #520)

## Request

[Card #520](https://github.com/danielplan/software-factory-core/issues/520),
filed by the factory itself (decision 0055): the prototype start command
stopped working with `Error: Cannot find module '…/X-12/a/scripts/make-environment.ts'`.
The setup must start a prototype, name its demo, start over from fresh demo
data, open signed in on every page and show in the board's frame.

## What I found

- `prototype.start`, `prototype.reset` and `prototype.demo` (`examples/acme`)
  are in `factory/factory.json` already; Kobble's page has no sign-in and
  sends no frame rule (card #246 checked that).
- The fault: `scripts/kobble-prototype.mjs` runs from the project's folder
  (`$FACTORY_PROJECT`), in the prototype's copy. Since card 516 it makes the
  demo's environment with the copy's `scripts/make-environment.ts`. A
  version's copy cut on an older main keeps that main's code (X-12/a is cut
  at 794f9b30, before that script existed), so the newer start asked for a
  file its copy never had.
- Reproduced in a stand-in copy of old main: the start stopped with the card's
  exact error.

## Done

- The start makes the environment with the copy's `make-environment.ts` when
  it has one, and the older way (copy the copy's `examples/acme`, no signals,
  `git init`) when it has not.
- Test first, seen failing with the card's error:
  `packages/server/test/prototype-start-copies.test.ts` (a copy made of
  stand-ins for the server and Vite, with and without the script).
- Tried for real: the start in a worktree of old main (794f9b30) made the
  demo and printed `FACTORY_URL=…`; the start in this copy still does.
- Docs: the lessons page `test-where-parts-meet.md`.

## Not done

Nothing in the plan is left. No screen changed, so no screenshots. Start over
(`prototype.reset`) runs the same command: every start makes a fresh
environment, so it already remakes the data from the demo.

## Learnings

- A command the project keeps runs in copies of any age: it may use only what
  every copy has, or must fall back when a file is missing. Written in the
  lessons page.

## Result (feature check)

**What was built:** the prototype start (`scripts/kobble-prototype.mjs`) makes
the demo with the copy's `make-environment.ts` when the copy has one, and the
older way (copy `examples/acme`, no signals, `git init`) when it has not, so a
copy of any age starts instead of stopping with "Cannot find module".

**How to try it:** in a copy, run `prototype.start` (`node
"$FACTORY_PROJECT/scripts/kobble-prototype.mjs"` with `FACTORY_PROJECT` and
`FACTORY_COPY` set); it prints `FACTORY_URL=http://127.0.0.1:<port>/#signals`.
`prototype.reset` is the same command.

### Journeys

1. **A person wants to start a prototype in a current copy.** Ran the start in
   this copy (foreground, stopped after 90 s). Happened: the demo was made
   next to the copy, the server and Vite started on free ports, and
   `FACTORY_URL=http://127.0.0.1:53106/#signals` was printed. No errors in the
   output. (I removed the `build-demo` folder it made afterwards.)
2. **A person wants to start a prototype in a copy cut on an older main.**
   Not run by me against a real old checkout; the two tests in
   `packages/server/test/prototype-start-copies.test.ts` (copy with and without
   `make-environment.ts`, stand-ins for the server and Vite) pass. The builder
   reports a real run in a worktree of 794f9b30.
3. **A person wants to start over (reset).** The same command as start
   (`factory.json`), so journey 1 is also this one: every start remakes the
   environment from the demo.
4. **A person opens the prototype's page signed in, in the board's frame.**
   Opened this copy's running page (`http://127.0.0.1:20098/#signals`, same
   Vite page and server as a prototype): it opens straight on Home, signed in,
   no sign-in page. Its responses (page and `/api/kobble/signals`) carry no
   `X-Frame-Options`, no `Content-Security-Policy`/`frame-ancestors`, no
   cookie and no redirect. Console: two React warnings (see Noticed).
   ![the page opened with no sign-in](factory/runs/issue-520-signals-page.png)

Nothing new on screen changed in this card; no layout was compared.

### Not checked

- The board's own frame (the Factory page embedding a prototype) was not
  clicked: the board is not one of this copy's products. Checked instead that
  no frame rule or sign-in is sent.
- A real start in a copy of old main: covered by the tests above, not by me.
- Starting the command in the background (to open its own page in the browser
  while it runs) was refused by the session, so I did not look at the page on
  the started prototype's own port.

### Noticed

- The page logs "`<button>` cannot be a descendant of `<button>`" (a hydration
  error) in the Sprocket ask bar (`SprocketAsk` with the `Face` button inside
  a button). Not from this branch (it changes no page code); worth a card.

### Fixed while checking

Nothing.

## Refactor review

Reviewed the diff against its purpose and its caller (the factory runs
`prototype.start` and `prototype.reset`, both this script, in a copy of any
age). The fallback repeats the older way of making the demo on purpose: that
copy's server expects that shape, and the lessons page names the exception.
One small change: `demo()` now only chooses between `madeBy` (the copy's
`make-environment.ts`) and `madeTheOlderWay`, so each way reads on its own.
No library covers this. Behaviour unchanged; the two start tests pass.

## Knowledge base

Written: the lessons page `test-where-parts-meet.md` says a command the
project keeps (the prototype start) runs in a copy of any age, and must fall
back when a file newer copies have is missing ([card 520](issue-520-keep-the-prototype-setup-working.md)).
Nothing else changed: the prototypes page is over its size limit and may not
grow, and no decision is new. The lesson is core's own (Kobble's start script),
not one for every company.
