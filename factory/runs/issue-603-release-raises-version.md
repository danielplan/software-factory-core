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
