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
