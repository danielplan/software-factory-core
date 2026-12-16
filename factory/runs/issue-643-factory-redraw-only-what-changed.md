# Card #643: Factory page: redraw only what changed

Card: https://github.com/danielplan/software-factory-core/issues/643

No prototype (exploration X-37, `prototype=none`).

## Plan and checks

Today the board's read has the stamp of the factory's last read in its address
(`/api/kobble/factory?read=N`), so each refresh is a new query with no answer yet:
`useRead` returns `null` and the whole board is removed, then drawn again. A failed
refresh shows the problem and no board.

1. `api/query.ts` `useRead(path, schema, { keep: true })`: `placeholderData:
keepPreviousData` (as `features/updates/whats-new.tsx`) so the last answer stays
   while the next comes in. On a failed read the last good answer (the cache's newest
   answer at the same address without its query string) stays and `Read.stale` is true
   (no `problem`). Next good read: `stale` false again.
2. Structural sharing across addresses: for a `keep` read the new answer is shared with
   the last good one (`replaceEqualDeep`), so an unchanged card, column or part keeps its
   identity. (TanStack shares only within one key; the address changes here.)
3. `readAgain(label?)`: a label (the event's `what`) invalidates only the reads it names
   (`api/read-labels.ts`: label to address prefixes); no label, or one the table does not
   know, re-reads all (as today).
4. `live.ts`: the `kobble-changed` event passes its label.
5. Factory page: `useFactoryView` reads with `keep`; a quiet note when `stale`
   (`factory.refreshFailed`, en/it/de). `Card` and `Column` are `memo`; `without()` keeps
   the identity of columns that lost no card.

Checks (unit, node:test, no DOM exists in the tests): previous answer kept while the next
address loads; failed read keeps the last good one and says so, clears on the next good
read; unchanged parts of a new answer keep identity (what `memo` relies on); a labelled
event invalidates only its reads, no label all, unknown label all. The `memo` on `Card` and
`Column` cannot be rendered in a test here (no DOM): left for the feature check in the
browser, with the Board gallery.

## Reach

- `useRead` has other users (every page's reads): only reads that pass `keep` change.
- `readAgain` callers: `live.ts` (stream's open: no label, all), `sending.ts` (no label).
- Board cards and columns: `Card`, `Column` (also used by nothing else).
- The Board gallery (exploration X-6 of the demo) to look at on main and in the copy (the feature check).
- Words in en/it/de `factory.json`.
- Docs: Factory feature page, dashboard `BLUEPRINT.md`.

## Result

Built: `useRead({ keep })`, `keptReadOf`, `readFrom`, `lastAnswer`, `readAgain(label)`,
`read-labels.ts`, the quiet note (`factory.refreshFailed`), `memo` on `Card` and `Column`.
Unit tests: `packages/dashboard/test/keep-reads.test.ts` (9), all 345 dashboard tests, both
type checks and lint on the changed folders pass. Not looked at in a browser by the
builder (no addresses for the copy's products in this session): the feature check
does that, with the Board gallery.

## Refactor

Reviewed `query.ts` (`keptReadOf`, `readFrom`, `lastAnswer`, `readAgain`), `read-labels.ts`, `live.ts`, the page's note and `without()`, and `Card`/`Column`. No library covers what is home-made here (TanStack's `replaceEqualDeep` and `keepPreviousData` are used). Dead code, duplicates and dashboard borders checks pass. No change worth making; `lastAnswer` joins reads that differ only in their query string, so a future `keep` read on an `?id=` address must not use it (said in its comment).

## Later

- A "work" event (`changed("work")`) also changes what Home blocks of other extensions
  may read; none read it today, the table in `read-labels.ts` is where to add one.

## Feature check

Checked in the running page (Factory board of the demo project) by a checker that did not build it. Faults were made with the browser's own request interception (a slow answer, a changed card title, a 500); nothing in the product was changed.

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** The Factory page keeps showing the last board while a new read comes in: no blank moment, no whole board removed and redrawn.
   - **Did:** Opened Factory, delayed the board's read by 3 s, clicked "Read it again", sampled the board every 300 ms, and marked every element of `main` beforehand.
   - **Saw:** The new address `/api/kobble/factory?read=…` was asked; for the whole wait 4 columns and all 260 elements stayed, none replaced, never "Reading the board…".
     ![Board while the read is pending](factory/runs/issue-643-while-reading.png)
   - **Verdict:** Proven: the board stayed untouched while the next read was in flight.
2. **Promise:** If a refresh fails, the old board stays, with a small quiet note; it clears on the next good read.
   - **Did:** Made the board's read answer 500, clicked "Read it again", then removed the fault and clicked it again.
   - **Saw:** All 4 columns stayed (262 of 262 elements the same), the quiet line "Could not read the board just now. Showing the last one." appeared under the header, no "That did not work" box; after the good read the line was gone.
     ![Failed refresh](factory/runs/issue-643-refresh-failed.png)
     ![After the next good read](factory/runs/issue-643-refresh-healed.png)
   - **Verdict:** Proven.
3. **Promise:** Only what changed redraws: a card, column or part with the same content stays as it is (no re-entry, no lost hover or open panel).
   - **Did:** Changed only #45's title in the answer, hovered #901, refreshed with the keyboard (pointer stayed), read each Card/Column's props from the live React tree before and after. Separately opened the panel of #901 and refreshed.
   - **Saw:** Only card #45 and the Review column got a new object; the other 15 cards and 3 columns kept theirs. No element added or removed, the new title showed in place, #901 stayed hovered (7 hovered elements before and after). The card panel stayed open (same node, 323 of 323 elements kept).
     ![One card changed](factory/runs/issue-643-one-card-changed.png)
     ![Panel after refresh](factory/runs/issue-643-panel-after-refresh.png)
   - **Verdict:** Proven.
4. **Promise:** A "kobble-changed" event re-reads only the answers its label names.
   - **Did:** Fired real events: a "home" one (saving Home's arrangement) and an "updates" one (`/api/updates/look`) while on Factory, watching every request.
   - **Saw:** "home": no read repeated (only the save). "updates": only `GET /api/updates` repeated, no board, signals, support, feedback or explorations reads.
   - **Verdict:** Proven.
5. **Promise:** No label re-reads all, as today.
   - **Did:** Reloaded the page (the stream's open sends no label) and read the requests.
   - **Saw:** The signals, testing, explorations, updates, lan, board, support and feedback reads all repeated after the stream opened. Also the unit test for an event with no or an unknown label.
   - **Verdict:** Proven.
6. **Promise:** The unit tests: previous board kept, unchanged parts keep identity, a labelled event invalidates only its reads.
   - **Did:** Ran `keep-reads.test.ts`.
   - **Saw:** 9 of 9 pass.
   - **Verdict:** Proven.

### Journeys

1. **A person wants the board not to blink on a refresh.** Home, Factory, "Read it again", with a slow answer. The board stayed. Console: no new errors.
2. **A person wants to know when the board could not be read.** 500 on the read, then a good one. Note shown and gone. The only console error was the 500 made on purpose.
3. **A person has a card open or hovered while the board changes.** Panel stayed open; hover stayed; only the changed card's text changed.
4. **A person works elsewhere while something changes.** Home save and updates check: only the named reads repeated.
5. **In reach, not in the card: other pages.** Home, Signals, Explorations, Releases, Personas, Testing all load with their data, no problem box, no new console errors (only the existing "button inside a button" warning of the Sprocket bar, present before this branch).
   ![Signals](factory/runs/issue-643-signals.png)
   ![Home](factory/runs/issue-643-home.png)
6. **In reach, not in the card: the Board gallery.** `/explore/X-6` opens and draws all its cards (it is the explorations' own board, which this branch does not touch).
   ![Board gallery](factory/runs/issue-643-gallery.png)
   Not compared side by side with main (no address for main this turn); judged by the card and the diff.

### Later

- The quiet note pushes the columns down by about 30 px while it shows (and back when it clears): a small jump. A reserved line or placing the note in the header would avoid it.
- While checking, saving an empty Home arrangement emptied the demo's Home; it was restored with Reset layout.

## Knowledge base

Two lessons in `docs/reference/lessons/building-the-page.md`: a kept read's fall-back and structural sharing across addresses, and tests without a DOM. The Factory page's feature page and the page conventions were brought in line while building. Nothing is suggested for the core beyond these two lessons, which hold for any company's page built from this kit.
