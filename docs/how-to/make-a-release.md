# Make a release of the core

[Knowledge base](../index.md) · [How-to guides](index.md)

**Type:** How-to · Answers: how is a version of the core made and published, with its notes, so the companies' projects can take it?

A project installs the core straight from this repository, at the tag of a
release, and `software-factory upgrade` brings its factory to that version.
What a release brings for the team lives in the notes of its GitHub release
([decision 0016](../decisions/0016-release-notes-on-github-releases.md)),
made on Kobble's own Releases page: this repository is a product its own
factory releases like any other.

1. **Migrations.** Every change a company would have to make by hand has its
   migration in `packages/server/src/upgrade/migrations.ts`, for this
   version. What it cannot decide alone it leaves to the owner, in a line.
   A migration's version is never above `CORE_VERSION`
   (`upgrade.test.ts`), so the change that adds one raises it.
2. **Merge what is to ship.** `npm run verify`, commit on a branch and open
   a pull request; work reaches main only through one. Merge it.
3. **The number.** Nothing to do by hand: `CORE_VERSION` in
   `packages/core/src/version.ts` is raised by Release itself (step 4), by
   the rule in [versions](../reference/versions.md#which-number-to-raise).
   You may raise it in a pull request of your own before; then that is the
   number Release takes.
4. **The release and its notes.** In Kobble, on this repository's factory,
   open the Releases page and press **Prepare the release**: the kobold
   reads the pull requests merged since the last release and drafts the
   notes, in English, with the same notes in Italian and German. The number
   is `CORE_VERSION` as it is on main while that is higher than the last
   release; else the kobold's suggestion, which you may change. Press
   **Release**. When `CORE_VERSION` on main is not ahead of the last release,
   the page first raises it itself ("Raising the version in the code to
   x.y.z"): it opens the one-line pull request `Version x.y.z` (branch
   `version-x.y.z`), merges it and waits until main says the number. Only then
   does it make the tag `v<version>` on that merge commit and the GitHub
   release with the notes. If the pull request cannot be made or merged, the
   release is refused in plain words ("The code still says 0.15.37. Raise
   CORE_VERSION to 0.15.38 first.") and nothing is tagged; raise it by hand
   and press Release again. To change a word afterwards, edit the release on
   GitHub, keeping its shape (below).
5. **Publish.** Kobble's own factory does this by itself, as its
   `release.after` hook (`factory/factory.json`,
   [decision 0061](../decisions/0061-a-project-hooks-into-its-releases.md)):
   in a clean copy at the tag, `npm ci` then `npm run release -- --push`.
   The Releases page shows it running, done, or failed with **Run again**.
   The script checks that the tag's `CORE_VERSION` is the number of the
   GitHub release (the hook passes it as `FACTORY_VERSION`; if not, it says
   which step to fix) and that the release `v<version>` has its notes in
   English, Italian and German, builds the core as one package (compiled to
   JavaScript, its own packages bundled in it, the page built, and
   `release-notes.json` beside the README: the offline copy at the root
   joined with the GitHub releases' notes), commits it onto the `release`
   branch in a detached copy of its own and tags it `release-<version>`,
   then pushes both. It runs from any copy of the repository; by hand,
   without `--push` it stops before pushing.

The build is `scripts/build-release.mjs`, the publishing
`scripts/publish-release.mjs`, the notes for the package
`scripts/kobble-notes.mjs`; the release branch's working copy is
`.release/`, made for each run and removed after. Both read GitHub with the GitHub CLI of
the person releasing.

## The shape of the notes

The release's text is read back by Settings › Updates, so it keeps one
shape (`packages/core/src/release-notes.ts`): one line per change,
`- New: **Title.** One or two sentences.` (`New`, `Changed` or `Fixed`, in
English in every language; Markdown is fine inside), English first, then
each other language in a section of its own:

```markdown
- New: **Title.** Text.

Pull requests: [#36](…), [#37](…)

<details lang="it">
<summary>Italiano</summary>

- New: **Titolo.** Testo.

</details>

<details lang="de">
<summary>Deutsch</summary>

- New: **Titel.** Text.

</details>
```

No instructions: upgrading is automatic. Lines that are not changes are
left out of the page.

## The past releases

The notes of the releases before 0.14.1 were written in files at the root.
They are in the offline copy, `release-notes.json`, and
`node scripts/draft-past-releases.mjs` says which of them it would make as
**draft** GitHub releases (one per version whose tag `v<version>` is there
and has no release yet); `--create` makes them. Read each draft on GitHub
and publish it.

## Check

- The GitHub release `v<version>` shows the notes, with Italiano and Deutsch
  folding open.
- The tag `release-<version>` is on the `release` branch on GitHub.
- In the example company, or any project, pinning that tag, `npm install`
  and `npx software-factory upgrade` finish without problems, and Settings ›
  Updates shows the notes in each language.
