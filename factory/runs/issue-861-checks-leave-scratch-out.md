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

## Result

Every check and test command here, and in new products from the three kits, leaves the factory's
scratch folder out. `npm run test:file` refuses to run without a file. An upgrade tells an existing
project in one line what to add. The card has no screen, so the proof is what the commands print.

Fixed while checking: the upgrade step moved from 0.16.5 to 0.16.6. 0.16.5 was released on main
without this card, so a project on it would never have seen the line. Main is merged into the branch.

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** Every check here skips the scratch folder, one deeper in the tree too.
   - **Did:** Put unused, badly formatted, copied and failing files in `factory/scratch/` and `packages/server/factory/scratch/`, then ran `format:check`, `lint`, `typecheck`, `deadcode`, `duplicates`, both `check:borders`, `check:records`, `check:docs`, `check:docs-follow`, and `prettier .`, `jscpd .`, `knip`.
   - **Saw:** None named a throwaway file. With main's settings put back for a moment, Prettier, jscpd and ESLint listed the nested ones, and knip listed `factory/scratch/…: no-such-package`.
   - **Verdict:** Proven: the same files show before the change and not after it.
2. **Promise:** Real problems still show.
   - **Did:** Put the same kinds of problem in `packages/server/src/` and a failing test in `packages/server/test/`.
   - **Saw:** Format, lint, type check, unused code and copy-paste each named the `zz-real` files; the test run printed `REAL-FAILURE-861`.
   - **Verdict:** Proven: each check that could see the real problem reported it.
3. **Promise:** The test commands never pick up tests from the scratch folder.
   - **Did:** Ran `npm run test:file` with patterns reaching for the throwaway test, and listed what the full run's pattern matches.
   - **Saw:** `'**/zz-real*.test.ts' '**/*throw*.test.ts'` ran 1 test, the real one. The full pattern matched 509 files, none in a scratch folder. The whole suite is left to the factory.
   - **Verdict:** Proven: no throwaway test was run or matched.
4. **Promise:** The one-file command refuses to run without a file.
   - **Did:** Ran it with nothing, with a flag only, with `.`, with `factory/scratch` and with a pattern matching only throwaway tests.
   - **Saw:** Each printed "Name the test file to run…" and exited 1.
   - **Verdict:** Proven.
5. **Promise:** New products made from the kits skip it too.
   - **Did:** Copied the three starters to a temporary folder, installed them, added throwaway files in `factory/scratch/` and real problems, ran their format, lint, unused-code, copy-paste, test and coverage commands.
   - **Saw:** No output named a throwaway file in any of the three; each reported the real problems.
   - **Verdict:** Proven: this covers the starters' own checks, which the builder had not run.
6. **Promise:** Existing products keep their settings, and the upgrade says in one line what to add.
   - **Did:** Ran the real `upgrade` on a made-up project on 0.16.5 with the old settings, again, and once with the new settings.
   - **Saw:** The first said the one line under "Needs you" and the settings files were unchanged; the second and third did not say it.
   - **Verdict:** Proven.

### Journeys

1. **A developer checks a project with throwaway copies lying in scratch.** Promises 1 to 5 above: only the real problems were listed.
2. **An owner upgrades an existing project.** Promise 6. The made-up project had no knowledge base or `product.json`, and the upgrade said so, as expected.

### Later

- A starter's structure test walks all of `src/`, so a scratch folder made inside `src/` fails it. The factory's scratch folder is never there.
- `npx eslint .` at the core's top folder stops with an error on `examples/acme`; `npm run lint` does not look there.

### Next step

- **Answer:** Ready to merge
- **Say:** Every check and test command was tried with throwaway files in the scratch folder. None picked them up, and real problems still showed. All 6 points were seen working.

## Learnings

Lessons: `docs/reference/lessons/checks-and-scratch.md`; the release how-to says that a migration
raises `CORE_VERSION`.

## Checks before the pull request, round 1

- `prototype-address.test.ts` failed: `portsRunningIn` threw away `lsof`'s whole answer when it
  ended with 1 (a listed program had just ended). Fixed in `packages/launcher/src/listener.ts`,
  with `listener.test.ts`. Under 30 parallel runs: 26 failures before, 1 after (a single-port
  lookup, probably the 2 s limit).
- A second test ("expected 8", name cut from the report) passed in a full run (2403 pass, 0 fail)
  and in repeated runs of the likely files under load.
