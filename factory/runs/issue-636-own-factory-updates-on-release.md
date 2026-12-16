# Card #636: Kobble's own factory updates only on a release

Card: https://github.com/danielplan/software-factory-core/issues/636

## Plan and checks

Agreed plan is on the card. Built in this order:

1. Server: take away what restarted/rebuilt on a merge to main
   (`changesOwnSource`, `ownSource`, `buildPage`); the update path keeps
   `newKobble` and `oldKobble` (the release path).
2. Server: `ReleaseView.unreleased`, the merged pull requests since the
   running release's `v<version>` tag, only in Kobble's own repository.
3. Bin: the workspace server's `bin` is renamed `software-factory-source`
   (it clashed with the release's `software-factory`, so `npx software-factory`
   could be either); `software-factory` is now only the release.
4. Page: Settings > Updates says quietly "N changes merged, in the next
   release" (en/it/de). No button, no sidebar row.
5. Docs: `after-an-update.md`, `settings-and-updates.md`, README, versions,
   tutorial, lessons; decision 0097.

## Done

All five steps built and committed (code `0c200665`, docs `c3999ed4`).
Checked: the tests near the change (79 pass), type check, lint, dead code,
docs and size checks. Not run: the whole suite (the factory's), a real hub
restart, a screenshot (no addresses for this copy's page were in the session).

## Found

- The plan said `node_modules/.bin/software-factory` pointed at the
  workspace's source; in this copy it pointed at the release, in the owner's
  it depends on what npm linked last: both packages declared the command.
  Fixed at the root by renaming the workspace's bin (`software-factory-source`).
- `lefthook.yml` and the root `verify`, `check:docs` and `check:format`
  scripts use `software-factory`: they now run the release's checks, as they
  did here already. The hooks file is the core's to overwrite, so untouched.
- The released Kobble (0.15.39) reads its files with strict schemas. Main has
  since added fields to them (`handedOver` on plan lines #629; topic, about
  and detail on signal groups #628; `technical` on drawings): data written by
  the source with them would be refused by 0.15.39. So the first switch
  should be to a release made from main (it brings them), not 0.15.39.
- `check:borders:server` has 5 violations already on main (environment/open.ts
  and check.ts); not from this card.

## Refactor review

Reviewed the diff (`3e6f1230..HEAD`) against the plan and the callers of
`afterUpdate`, `servedUpdates`, `updatesOf`, `unreleasedChanges`,
`portOfKobble`. Nothing left in the code that only served running from
source (`changesOwnSource`, `ownSource`, `buildPage`, `isPageSource` and the
`run` call for the page build are gone; `run` is still used elsewhere in
`session-updates.ts`). The count lives in its own small helper in
`served.ts`, the git question beside `runsAnOldKobble` in
`running-kobble.ts`; no new library, no split worth making (files stay under
the limits; the pages that grew were trimmed in the docs commit).

One change: `updates-unreleased.test.ts` waited a fixed 50 ms for an
asynchronous count; it now polls up to two seconds for the value it expects
(three runs pass). No behaviour change.

Later: `check:borders:server` has 5 violations on main already
(`environment/open.ts`, `environment/check.ts`).
