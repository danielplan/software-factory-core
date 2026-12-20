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
  (X-6) has prototype cards (see Browser verification).
- Moments (#671) still open an address without any restart: unchanged.

## Done

All of the plan's steps are built (server: kept address and situation, switch
no-op, `switching`, `knows`; page: row loading, no-op, Bigger row; docs).

## Not done / later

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
- The saved run is now read once per persistence update. The previous address
  and the write comparison come from the same read. Startup trials and
  restart recovery share the HTTP request and timeout, with the same status
  limits of below 500 for a trial and below 400 for a saved page.
- All 41 focused tests passed after these changes. The root type check still
  reports the baseline error noted below.

## Browser verification

The attached Playwright session ran against this lane's Acme demo on port
20198 with a dedicated project registry. The temporary Orders fixture served
its data from an API and its page from a higher port. Its counts were 0 for
First visit, 36 for Busy week and 3 for Ordinary day.

- Busy week stayed selected after replacing the Kobble process. The page
  still opened on 57223 and showed 36. API port 57222 returned 404 and the
  prototype PID and start count stayed the same.
- With the saved page on 55949 gone, a second restart started its replacement
  on 64829 and kept Ordinary day selected with 3 orders.
- Each pick on the board and in Bigger showed the matching data. Bigger
  stayed open and marked the previous state while the new pick spun and
  named the data being made. The older copy showed no unsupported choices.
- Picking the active Busy week left its URL and start count unchanged. Start
  over started a new process and kept Ordinary day. With Busy week and
  Ordinary day picked about a second apart, Ordinary day won and the
  superseded Busy week process was gone.
- The copy's Board gallery opened its empty, one-item, many-item and
  storage-full basket pages from its single State row. Bigger stayed open
  during those page changes. The same gallery was opened on main and its
  four board choices and Bigger were exercised for comparison.
- The dashboard built and its type check and all 32 focused tests passed.
  The root type check reported the same TS18048 on main and the card branch
  at `packages/server/test/expert.test.ts:237`.

## Independent feature check

The attached Playwright browser opened the factory-managed Acme copy on port
20198. The temporary Orders stand-in used the real Kobble start and reset
flows, with a separate lower-port API and a higher-port page. The gallery
prototype initially served the starter page for all moments. Once the local
demo's basket page was available, the four gallery moments worked in both
views. The supplied main screenshot shows the gallery with different seeded
content, so it only supports an overview comparison.

- **Pending restart proof:** this checker could use the running copy, but
  did not have a factory-controlled restart. Reopen the exploration after
  restarting Kobble while the Orders prototype stays alive on both ports.
  Verify the same address, the selected situation, and the matching open
  orders count. Repeat after stopping the prototype to verify the stale
  address produces a fresh running page. Capture a fresh after-restart image.
- **Older copy:** with three situations declared by the project and none in
  the prototype's older configuration, Bigger showed the Orders page and
  offered no situations. See `issue-672-independent-older-orders.png`.
- **Board and Bigger:** First visit, Busy week and Ordinary day showed
  0, 36 and 3 open orders. Bigger stayed open across picks. The spinner
  appeared on Busy week while First visit remained selected, and the panel
  said “Making the data for ‘Busy week’.” See the three
  `issue-672-independent-bigger-*-orders.png` screenshots and
  `issue-672-independent-bigger-loading-busy.png`.
- **Repeat pick and Start over:** clicking the selected state left the page
  visible and issued no situation switch. Start over closed Bigger, started
  a new Orders process and returned to Ordinary day with 3 orders. The page
  port changed from 56980 to 57106.
- **Rapid picks:** First visit then Ordinary day in Bigger ended on Ordinary
  day and 3 orders. The previous Busy week process and the superseded
  First visit process exited. The final process was still running when
  checked. See `issue-672-independent-bigger-rapid-result.png`.
- **Board gallery:** after the local basket page became available, the empty
  basket, saved item, many items with expiry notice, and full storage warning
  each showed distinct content. One State row controlled the choices in each
  view. See the four `issue-672-independent-gallery-checked-*.png` screenshots
  for Bigger.

All 32 focused tests passed. Root typecheck reproduced the previously
recorded TS18048 error in `packages/server/test/expert.test.ts:237`.

### Checker resumed on 20 December

The live card's latest owner comment was “continue”. The attached browser
opened the isolated dashboard. System offered controls for the demo's Orders
service and Shop. The checker still had no factory control for restarting
Kobble while preserving its prototype processes, so the three restart
promises above remain unproven independently.

I opened Board gallery from Explorations and switched all four basket
choices in Bigger. The selected choice and its link changed and the panel
stayed open. The freshly seeded prototype served the starter page for each
choice, so this run could only confirm the panel and row behavior. The
screenshot `issue-672-resume-gallery-starter.png` records that setup gap.

### Restart control after the owner's go-ahead

The owner kept the independent restart proof required and authorized a scoped
restart of the isolated Kobble, either through Playwright or on the checker's
cue through a factory-side harness. Playwright opened this run's assigned copy
on port 20098. System offered controls for Orders service and Shop. Settings
showed Kobble was up to date and offered no restart action. See
`issue-672-checker-updates-no-restart.png`.

The factory started the server on port 20099 but exposed no lifecycle handle
or harness cue for that instance. The demo startup script recreates the demo
project before starting Kobble, so it cannot replace the server while
preserving this run's fixture. The checker needs the factory to expose a
restart operation bound to this run's server and demo registry. It must leave
the dashboard and both prototype listeners running, report when the replacement
server is ready on the same address, and let the checker reopen the exploration
in the attached browser. For the stale-address journey, the fixture also needs
a scoped way to make only its saved page unavailable before a second restart.

Pending independent proofs: the same higher-port page returns while the lower
API port is live, an unavailable saved page yields a fresh working page, and the
selected state still matches the visible data after restart. No restart occurred
in this resumed check. The builder's pictures remain supporting evidence only.
