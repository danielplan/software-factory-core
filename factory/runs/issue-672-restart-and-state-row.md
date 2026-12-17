# Card #672: A prototype shows an error page after a Kobble restart, and its State row says things that are not true

Card: https://github.com/danielplan/software-factory-core/issues/672

## Plan and checks

Looked at first (check-main, build line): bug 1's code (`runningFrom`) was
unchanged on main; #671 changed which states a row offers (bugs 3, 4, 7 in
part) and nothing else this card names.

Design:

- **Bug 1.** The address the start command gave is kept beside the copy
  (`<copy>.run.json`, `prototypes/kept-run.ts`) when a version runs. A start
  after a restart (`bringUp`, adopt) takes it up only when a program running
  inside the copy listens on its port and it answers with a page (status below
  400, `servesPage`); else the start command runs. No guessing from ports.
- **Bug 2.** The same file keeps the situation shown; a run not seen since the
  start takes it up (`rememberedRun` in `set`).
- **Bug 3.** `knows` on the run: the situations the copy's own company file
  names (`knownIn`); the dashboard offers only those for an own demo
  (`dataOffered(…, knows)`), the server refuses another.
- **Bug 5.** `switchTo` does nothing for the situation a running (or
  starting) version shows or is made for; the row does not ask for the data
  entry already on (`dataNeededBy`).
- **Bug 6.** `switching` on the run (the situation being made; `situation`
  changes only when it runs). The row keeps the old one marked and shows the
  picked one with a spinner (`isLoading`, `markedKey`, `use-state-row.tsx`);
  the starting card says "Making the data for “…”" (`dataMade`).
- **Bug 8.** The Bigger view has the row and stays open while a pick starts the
  prototype again: its state lives in `Shown` (`prototype-view.tsx`), not in the
  live screen, and it shows the starting card in place of the page.
- **Bugs 4 and 7.** Come from #671 (one row; a moment opens an address, and
  a data set the same page's data): checked again here, see below.

Checks:

1. `prototype-address.test.ts`: restart with an API on the lower port takes the
   page up; an address kept that answers 404 starts again (both fail on the old
   `runningFrom`).
2. `prototype-start-over.test.ts`: a switch shows `switching`, one already on
   starts nothing; the situation is kept over a restart; a situation the copy
   does not know is refused.
3. `state-row.test.ts`: `knows`, no-op pick, loading and marked.
4. Browser (feature check): restart with a prototype running, every state on
   the board and in Bigger, the state already on, an older branch.

## Reach

- The run (`VersionRun`) gains `switching` and `knows`: read by the page
  schema (`schemas/explorations.ts`), the row, the starting card.
- `PrototypeMode.set` now writes beside the copy (`<copy>.run.json`): every
  start, stop and switch; copies removed with their idea's folder take it with
  them (a card's copy leaves one small file, as `.used` does).
- The Bigger view moved from the live screen to `Shown`: the card's Bigger
  icon, Start over from the panel (closes it), phone-framed products.
- `Starting` is used by the card and now the panel.
- Board cards: the prototype card's State row and Bigger. The Board gallery
  (X-6) has prototype cards; not opened here (see Not proven).
- Moments (#671) still open an address without any restart: unchanged.

## Done

All of the plan's steps are built (server: kept address and situation, switch
no-op, `switching`, `knows`; page: row loading, no-op, Bigger row; docs).

## Not done / later

- Bug 4 and 7 were not tried in a browser by the builder.
- A data state already marked is not asked for again in either kind of
  prototype (own demo or shared world); a world's reset by picking it again
  is gone with it.

## Refactor review

Reviewed: the server's kept run (`kept-run.ts`, `adopt.ts`, `mode.ts`
`set`/`switchTo`/`bringUp`), the row's logic and hook (`state-row.ts`,
`use-state-row.tsx`) and the Bigger view's move to `Shown`
(`prototype-view.tsx`, `prototype-bigger.tsx`), with their callers
(`prototype-node.tsx`, `lane-boxes.tsx`, `situation-route.ts`, the keeper).

- Changed: `set` read the kept file on every line a start printed; now only a
  change of state, address or situation touches it (`keepVersion` compares).
  The two thin wrappers in `mode.ts` went (it is 392 lines, under the limit).
  Behaviour is the same; the prototype tests pass again.
- Looked at and left: a failed switch request cannot leave the row loading
  (`useBoardDo` catches, and `asking` clears in `finally`); the row and the
  Bigger view draw one element from one set of picks, so they cannot differ; no
  library covers a small file of two values.
- Later: the situations a copy knows (`knownIn`) is read from the copy's
  company file once per start, so a branch brought up to date while the
  prototype runs shows its new situations only after the next start.
