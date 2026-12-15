# Card #603: Release raises the core's version itself

Card: https://github.com/danielplan/software-factory-core/issues/603

## Plan and checks

1. `numbers.ts`: `codeVersion` = `aheadOf(said.core, last)`; a helper says the
   code _keeps_ a version (`said.core !== null`) that is not ahead of the last
   release (`needsRaise`).
2. Host (`code-host.ts`, `github/releases.ts`): `CodeReleases.branchWith`
   (a branch off main with one file changed) and `create` with an optional
   `commit` to tag; the version PR itself is opened and merged through the
   host's pull requests in `product-releases.ts` (`raise`), then main is read
   until it says the number.
3. `routes.ts`: `makeRelease` raises first when needed, tags the merge commit;
   `raising` is told to the page (line "Raising the version in the code to
   x.y.z"). A failure is refused in plain words, nothing tagged.
4. `scripts/publish-release.mjs`: the tag's CORE_VERSION must equal the GitHub
   release's number; the message says which step to fix.
5. Docs: `docs/how-to/make-a-release.md` steps 2-3; words in en/it/de.

Tests: `release-numbers.test.ts`, `releases.test.ts`, a publish-release test.

## Decisions

- `codeVersion` already returned `aheadOf(said.core, last)`; what was missing
  was the distinction, now `unraisedVersion(said, last)` (the version the code
  keeps without raising it), and Release acting on it.
- The version pull request is made through the GitHub API (branch, one-file
  commit) plus `gh pr create` / `gh pr merge` the host already has, so no
  checkout is needed. Branch `version-<number>`; a branch or open PR left by
  an earlier try is moved to main / reused.
- Main is read up to 5 times, 2 s apart, after the merge before tagging; tests
  pass `pause` to skip the wait.
- `publish-release.mjs` compares CORE_VERSION to `FACTORY_VERSION` (what the
  release.after hook already passes); run by hand there is nothing to compare.
- Test helpers moved to `test/releases-world.ts` (max-lines), new tests in
  `release-raises-version.test.ts`.
- Not looked at in a browser: the "Raising the version…" line shows only while
  a real Release goes through a connected GitHub repository, which this copy
  does not have; it is one status line, words in en/it/de.

## Done

All five steps built; focused tests, type check, lint of the touched files,
knip, docs checks pass. The full verify is the factory's.

## Refactor review

Reviewed the whole diff against its callers (`routes.ts` → `product-releases.ts`
→ the GitHub host, the page, `publish-release.mjs`). Nothing needed a split:
the host owns the branch and file change, `product-releases.ts` owns the
version pull request and the wait for main, `routes.ts` owns the refusal and
the page's `raising` state. Standards: the GitHub CLI the host already uses,
no new library. One small change: the route's page-state callback was called
`raise`, like `releases.raise`; now `tellRaising`.

Later (optional, not needed): `raising` is one value per factory, so two
Release presses at once would share it (the page disables the button while one
runs); a host other than GitHub fills `branchWith` and `merge` to make
releases.

## Result (feature check)

**Built:** Release raises the core's version itself. When `CORE_VERSION` on main
is not ahead of the last release, Release opens and merges the one-line
`Version x.y.z` pull request, waits until main says the number, then tags that
merge commit and makes the GitHub release. If that fails, Release is refused in
plain words and nothing is tagged. The page shows "Raising the version in the
code to x.y.z" meanwhile. `publish-release.mjs` refuses a tag whose
`CORE_VERSION` is not the release's number, saying which step to fix.

**How to try it (the owner, on a real GitHub repository):** on a core whose
`CORE_VERSION` equals its last release, with a pull request merged since, open
Releases, Prepare, press Release. Watch the line "Raising the version in the
code to x.y.z", then the new `Version x.y.z` pull request merged, the tag `v<x.y.z>` on
its merge commit and the release. To see the refusal, make the pull request
unmergeable (a required check that fails) and press Release.

### Journeys

1. **A person wants to open Releases after the change.** Steps: Acme project,
   sidebar, Releases. Happened: the page loaded ("Nothing merged yet", Prepare
   disabled-looking button, "No release yet"); `/api/releases` answers with the new
   `raising: null` and the page's schema accepts it. No console errors on the
   Releases page (the two errors on Home, a button inside a button, are not in
   this card's reach: Home is not touched by the diff).
   ![Releases page](factory/runs/issue-603-releases-page.png)
2. **A person wants to release a version the code did not raise; the version
   pull request fails; the code is already ahead; a pull request of an earlier
   try is left.** Not clicked: see below. Covered by
   `release-raises-version.test.ts` (6 tests: raise then tag the merge commit,
   merge refused, main not showing the number, branch of an earlier try reused,
   code ahead makes no pull request, a product without CORE_VERSION as before)
   and `release-numbers.test.ts`.
3. **A person wants to publish a tag whose CORE_VERSION is wrong.** Covered by
   `kobble-notes-release.test.ts` (`versionProblem`: equal, run by hand, and
   0.15.37 against release 0.15.38 with the fix in the message).

All of these passed (44 server, core and dashboard tests, run by me).

### Feature check limited

Reason: the main flow needs a connected GitHub repository that can open and
merge pull requests, and this copy has no stand-in for the code host (the demo's
stand-in is only the board; its repository is a local one that cannot merge).
Not tried in the browser:

- The line "Raising the version in the code to x.y.z" while Release goes through
  (its words in en/it/de and its rendering are in the diff and the dashboard
  test; the look of the spinner line was not seen). Try: press Release on a
  real repository as above.
- The real GitHub calls of `branchWith` (branch, one-file commit through the API,
  branch from an earlier try moved to main) and the merge and tag on the merge
  commit. Try: as above; the pull request, branch `version-x.y.z` and tag
  should appear.
- The refusal text on the page when the pull request cannot be merged.
- The release.after hook against the real tag (`FACTORY_VERSION` set by the hook).

Not compared with main: the page's layout did not change when nothing is
raising (the line shows only while `raising` is set).

### Fixed while checking

Nothing.

### Later

- `raising` is one value per factory, so two Release presses at once share it
  (the builder noted it; the button is disabled while one runs).
- The Home page logs a "button cannot be a descendant of button" hydration
  error (the kobolds' strip in the sidebar); not this card's.

## Knowledge base

The how-to (`make-a-release.md`) and the Releases reference page were brought
in line during the build. New lesson on size limits (test files, long message
lines, a feature page near its word limit). Nothing for the core's Later
section: the release flow is specific to the core's own releases.
