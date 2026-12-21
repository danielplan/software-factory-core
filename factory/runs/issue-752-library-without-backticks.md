# #752 The library check ignores a row whose name has no backticks

Card: https://github.com/danielplan/software-factory-core/issues/752

## Plan and checks

- A package counts as listed when its exact name is a whole word in the Library column, with or without backticks.
- Families (`@scope/*`, `name-*`) still need backticks; the Job and Why columns still don't count.
- The failure message says to write the exact name in the Library column, in backticks.
- Checks: unit tests in `packages/kits/test/libraries.test.ts`, the message in `packages/server/test/library-check.test.ts`.

## Done

- `libraries.ts`: exact names without backticks count; the report says how to write one.
- The page's library lesson says the same. No screen changed, so no screenshots.
- Tests of the two files (9) and the type check pass; the full verify is the factory's.

## Refactor review

Read the diff against its callers (the library check's report, the kits' starter and page tests). Table reading stays in `libraries.ts`, with one helper for the Library column; no library replaces it. No change made.

## Reach

- `unlistedPackagesOf` (`packages/kits/src/libraries.ts`) is used by the factory's library check and by the kits' tests (starters and the page).
- `librariesIn` stays as it is: it still decides whether a product has a libraries table at all.

## Result

A package now counts as listed when its exact name is written in the Library column of a libraries table, with or without backticks. When a package is missing, the check's message says to write its exact name there, in backticks. No screen changed.

### How to try it

Add a package to a product, write its name without backticks in the Library column of the product's `BLUEPRINT.md` (`## Libraries`) and run the factory's checks: it passes. Remove the row: the check fails and says how to write it.

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** A package listed without backticks passes the check.
   - **Did:** On a throwaway copy of the demo project, added `date-fns` and `@acme/widgets` to Shop, wrote both in its blueprint without backticks (one of them as `**@acme/widgets** (with zod).`) and ran the factory's library check.
   - **Mocked:** No builder run around it: the check was called directly, on the copy of the demo project, with made-up packages.
   - **Saw:** The check says: passes. Without any row, the same packages failed with "Shop: libraries no table names".
   - **Verdict:** Proven.
2. **Promise:** Removing the row makes the check fail again.
   - **Did:** Removed the `@acme/widgets` row and ran the check.
   - **Mocked:** As above.
   - **Saw:** "Shop: libraries no table names", listing `@acme/widgets` only.
   - **Verdict:** Proven.
3. **Promise:** The message says how to write the name.
   - **Did:** Read the failed check's message.
   - **Mocked:** As above.
   - **Saw:** "Write the package's exact name in the Library column, in backticks."
   - **Verdict:** Proven.
4. **Promise:** Families such as `@scope/*` still need backticks.
   - **Did:** Wrote `date-*` without backticks and `@acme/*` in backticks, and ran the check.
   - **Mocked:** As above.
   - **Saw:** `date-fns` was reported; `@acme/widgets` passed.
   - **Verdict:** Proven.
5. **Promise:** A name in the Job or Why column, or inside a longer word, does not count.
   - **Did:** Wrote the names only in Job and Why; then `date-fns-tz` in the Library column.
   - **Mocked:** As above.
   - **Saw:** Both names were reported in the first case, `date-fns` in the second.
   - **Verdict:** Proven.

Names in backticks still pass, as before.

### Journeys

1. **A person adds a library and lists it.** Steps: the five tries above. Happened: as in the Proof. The tests of the two changed files pass (9 of 9). Nothing on screen changed, so there are no screenshots.

### Later

- The kits' own Library cells hold ordinary words, and some are also package names: a Shop that added `through`, `on` or `shadcn` passes without a row (tried with those three, `toast` and `left-pad`: only the last two were reported). This follows the agreed rule "exact name as a whole word", so it was left as it is.

### Next step

- **Answer:** Ready to merge
- **Say:** A library listed without backticks now passes, and a missing one is still reported.
