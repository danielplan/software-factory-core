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

## Handoff

(filled in as work goes on)
