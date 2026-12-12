# A build copy is ready to check after the sync (card #434)

## Request

[Card #434](https://github.com/danielplan/software-factory-core/issues/434)
(fixes #410, #412, #414). After the sync, and on a fresh copy, the packages
other products use are built before the agent's turn and the checks, never
old or missing; done once per sync, not again inside every check.

## What was built

- `prepare` under `commands` in `product.json` (`packages/core/src/products/product.ts`).
- `buildShared` (`builder/shared-builds.ts`) runs a product's `prepare`, else
  `npm run build` for a shared package with a build script. It runs only when
  the product's committed code (git tree) is not what the stamp says; the
  stamp is `node_modules/.factory-prepared/<folder>` beside the packages the
  copy installed for it, so `npm ci` or a fresh copy clears it and the command
  runs again (#414). Uncommitted changes: run every time, never remembered.
- `readyCopy` (same file) is what the sync's `ready` step calls: install, then
  `buildShared`; a failing command there does not stop the card, the checks
  report it as a red check.
- Tests: `shared-builds.test.ts` (prepare, stamp, fresh copy, nothing
  declared), `builder-prepare.test.ts` (runs after the sync, before the first
  turn).
- Docs: `docs/reference/features/factory-checks.md`, `factory-folder.md`.

## Decisions

- No migration: `prepare` is optional and nothing a company has must change.
- The agent's own edits to a product with `prepare` make it run once more
  before the checks (its code changed), once, not once per check.

## Refactor

Reviewed `shared-builds.ts`, its two callers (`readyCopy` from the sync's
`ready`, `buildShared` from the checks), `install.ts`'s `lockHome`, and the
tests. One small change: the install-then-run step in `buildShared` is a
plain `if` instead of a comma expression inside a ternary. No behaviour
change; shared-builds and builder-prepare tests, type check and lint pass.
Nothing else worth changing: the helpers are local and used once, and no
library covers the stamp (a one-line file beside `node_modules`).

## Later

- Prepare is stamped by the product's own git tree only; a product whose
  prepare depends on another product's code (the app on the shared package)
  would need its dependencies in the stamp. Declare it in the product's
  `prepare` for now; revisit if a company needs it.

## Result (checked by a checker that did not build it)

**What was built:** a product can declare `commands.prepare` in its
`product.json`; the factory runs it after each sync (once the packages are
installed, before the agent's first turn) and again before the checks, but
only when the product's committed code is not what it last ran for. With no
`prepare`, a shared package with a build script gets `npm run build`. The
stamp lives in `node_modules/.factory-prepared`, so a fresh copy runs it again.

**How it was tried** (there is no screen, so no screenshots): the five tests
in `shared-builds.test.ts` and `builder-prepare.test.ts` pass; type check,
lint and `check:docs-follow` pass. Then, outside the tests' fake shell, the
real `buildShared` on a throwaway git copy with a shared package and an app
with a `prepare`: the first call ran both commands, the second ran neither,
and after deleting `node_modules` (a copy made again) the commands ran again.

**Seen while trying:** a product whose build output is not gitignored counts
as "uncommitted changes" after its first build and so runs its command every
time (as before this card, and as the run file says). Real kits ignore
`dist`, so it holds there.

**Not checked:** a real Coval-like run (the card's two incidents) and the
full `verify`, which is the factory's.

**Fixed while checking:** nothing needed.

## Later (from the check)

- A product whose build output is not gitignored never gets remembered; a
  line in the `prepare` docs ("ignore what it makes") would help a company.

## Knowledge base

Lesson added to `docs/reference/lessons/working-on-the-core.md`; the feature
page (`factory-checks.md`) and `factory-folder.md` were updated with the build.
