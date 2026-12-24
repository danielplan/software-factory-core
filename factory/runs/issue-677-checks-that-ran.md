# Kobble's own tests pass, and a card says "every check passes" only when checks ran

Card [#677](https://github.com/danielplan/software-factory-core/issues/677), again after #667 (taken back out).

## Plan and checks

1. All tests pass on main.
2. A card that changes Kobble (a product, or a shared package) is checked before its pull request.
3. A card never says "every check passes" when no check ran: it says "No checks ran", why and what to add.

## Found on main before building

- #847 and #775 already fixed item 1's causes (`hand-off-check` passes) and gave the server `verify:all` with `alsoChecks`.
- The builder's `checksFor` did not read `alsoChecks`: a card on `packages/core` alone ran no check and said every check passed.
- #667's "no checks" words were not there.

## Built

Carried over from `factory/issue-667`: `counts` (builder reads `alsoChecks`), `no-checks.ts` and its callers, the page and panel words, the tests. `hand-over.ts` redone by hand on its new shape (not checked list included). `scripts/verify-kobble.ts` is left out: main runs `verify:all`.

## Reach

- `checksFor` / `checksAgain`: a round's check, the recheck after a fix, merge on green's check on main.
- The sentences: ready for review, left for review, merged, built again, main brought in; the card history line and panel headline (en, de, it).
- `alsoChecks` already in the core's product schema and `software-factory verify`: no new field, no migration.

## Later

- A card that changes only `docs/` runs no product's check (it says so).

## Checked

- Affected tests (113, then 151 in 25 server files), dashboard tests and `no-company` (453): all pass. Format, lint, type check, knip, borders, docs checks: pass. The full `verify:all` is left to the factory.
- Page: the history of demo card #44 with the new note reads "Ready for review" (`issue-677-card-history.png`). The note was written by hand into the demo project (`build-3-demo-server`).
- The page shows such a note only by its kind: the reason and the advice are in the card's comment, not on the page.

## Refactor

Reviewed the diff against main, the callers of `checksFor`, `touches` and `openOrUpdate`, and the tests.

- Done: the folders a product's check covers are worked out in `touches.ts` alone (`alsoFolders`, `touchesAny`); `ADD_A_CHECK` is no longer exported. Same behaviour.
- Left: `software-factory verify` reads `alsoChecks` itself, on absolute paths given by the caller; the library check covers a product's own folder only, on purpose.
