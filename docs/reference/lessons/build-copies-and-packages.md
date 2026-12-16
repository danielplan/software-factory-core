# Lessons from sharing packages between build copies

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit lending packages to build copies and emptying idle ones, and what do we keep doing because of them?

- **A folder with packages is not a lender.** A `node_modules` folder being
  there says nothing about the lock file it came from, and the owner's own
  folder has no stamp. A copy clones only from a folder whose lock file hash
  and npm's own `node_modules/.package-lock.json` agree, and never while an
  installer runs in it (ours or any program: `installingIn`). Keep: know a
  lender by what is installed, and clone under a passing name, renamed when
  whole. The build the factory keeps in the packages (`.factory-prepared`) is
  not carried: it was made for the lender's code
  ([card 661](../../../factory/runs/issue-661-build-copies-share-packages.md)).
- **Packages are never unsaved work, and a tracked link by that name is not
  one either.** A project's git may track a link called `node_modules`;
  installing replaces it with a folder, which git shows as a change. The
  sweep's and the upkeep's look for changes leaves the name out
  (`copy-changes.ts`); anything else still keeps the copy. Emptying an idle
  copy takes only what git ignores, so a `dist` a project keeps stays.
