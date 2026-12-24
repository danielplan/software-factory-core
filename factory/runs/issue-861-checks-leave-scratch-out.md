# #861 Checks and test commands leave the scratch folder out

Card: https://github.com/danielplan/software-factory-core/issues/861

## The agreed plan

Every check here skips the scratch folder, scratch folders inside agents' copies too; the test
commands never pick up tests from it, and the one-file command refuses to run without a file; new
products made from the kits skip it too; existing products keep their settings, and the upgrade
tells the owner in one line what to add.

## Plan and checks

- Tests: the one-file command (`one-test-file.test.ts`), every settings file names the folder
  (`scratch-left-out.test.ts`), the upgrade's line (`upgrade-scratch.test.ts`).
- By hand: throwaway files in `factory/scratch/` and in a nested `factory/scratch/`, every check run.

## Reach

The checks of this repository and of the three starters; `npm run test:file`; the upgrade's "Needs
you". No screen.

## Done

- Seen first: knip reported a throwaway test in `factory/scratch/` (git's ignore did not stop its
  Node plugin). ESLint, jscpd and Prettier at the root did not show it, but named it nowhere either.
- knip uses `ignoreIssues`: `ignore` prints "Remove from ignore" whenever the folder is empty.
- `test:file` is `scripts/test-file.mjs`: flags read from `test`, so they cannot drift.
- The upgrade's line is said only when a product's settings do not name the folder.
- `CORE_VERSION` is 0.16.6, for the migration (0.16.5 was released without this card).

## Refactor

Reviewed the diff against the plan: the check settings, `scripts/test-file.mjs` and the upgrade's
step. One defect: knip's `ignoreIssues` lists finding types by name and lacked enum and namespace
members, namespace exports and types, and cycles (an unused enum member in a scratch file was
reported in a small project outside git's ignore). Added in all four settings, with a test.
Nothing else worth changing: the list is repeated per settings file because each starter is a
product of its own.

## Feature check

Throwaway files in the root and a nested `factory/scratch/`, real problems beside them: every check
here and in the three starters (installed in a temporary folder) left the throwaway ones out and
reported the real ones. A real `upgrade` from 0.16.5 said the line once and left the settings as
they were. Moved the release to 0.16.6: 0.16.5 was released without this card. A starter's
structure test walks `src/`, so a scratch folder made inside `src/` would fail it; none belongs there.
