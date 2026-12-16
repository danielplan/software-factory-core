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
