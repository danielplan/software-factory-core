# Releases

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does the Releases page turn what was merged into a numbered release with notes?

## What it does

The Releases page (`/releases`) turns everything merged since the last
release into a numbered release of the product, in one click. A release is
GitHub's own: a tag `v<x.y.z>` on the main branch's latest commit and a
GitHub release on it with the notes. Nothing is stored in the factory's
files; past releases are read back from GitHub. It is one release for the
whole repository, and needs a connected repository whose account may create
tags and releases.

- **The last release** is the highest `vX.Y.Z` tag; tags of other shapes are
  ignored. A pull request is merged since then when its merge commit is
  among the commits since that tag.
- **Prepare the release** asks a kobold to judge what was merged: whether
  people have to do something, or something they relied on changes or goes
  away, with a reason line, and to draft the notes in the same answer.
  Reading the page uses no AI; **Release now** uses the answer Prepare gave
  (asked again then only when the factory started again since).
- **The number** is worked out by the page, never taken from the kobold.
  When the code on the main branch already says the next version, that is
  the number, and a release can take no other: change the version in the
  code first. In the core's own repository that is `CORE_VERSION` in
  `packages/core/src/version.ts`, whenever it is higher than the last
  release. Elsewhere it is the `version` of the root `package.json`, but
  only when it is the very next patch or minor after the last release (from
  0.3.2: 0.3.3 or 0.4.0): many projects leave npm's or their starter's
  default there (`1.0.0`) and never raise it, so a version that skips
  numbers, raises the first number, or comes before the first release
  counts as none, as `0.0.0` does, and the tags decide. Otherwise it follows
  [the rule the core uses for itself](../versions.md#which-number-to-raise):
  the last number goes up; the middle one only when the kobold judges that
  people have to do something or something they relied on changes or goes
  away; the first one never by itself. Without the kobold's answer, the next
  patch is suggested. The first release is `0.1.0`. The team can change the
  number; it must be `x.y.z`, higher than the last, and not a tag that
  exists.
- **A code that keeps its version but did not raise it.** In the core's
  own repository, a `CORE_VERSION` not ahead of the last release says no
  number, yet the tag must not go on main as it is: it would carry the old
  number. **Release** then raises it first: the page says "Raising the
  version in the code to x.y.z" (the server's `raising`), opens the pull
  request `Version x.y.z` on the branch `version-x.y.z` (one left by an
  earlier try is used again), merges it, waits until main says the number,
  and tags that merge commit. If any of it fails, the release is refused
  ("The code still says 0.15.37. Raise CORE_VERSION to 0.15.38 first." and
  what the host said) and nothing is tagged. Code already ahead makes no
  pull request; a host that cannot merge (this computer's) makes no releases.
- **The reason** beside the number is the kobold's, shown only when it fits
  how the number goes up (patch, minor or major, which the page shows too):
  a reason for a minor never stands beside a patch. When it does not fit
  (the code says another number, or the team typed one), the page says why
  the number is what it is instead, and the release keeps no reason.
- **After Prepare and after Release** the page reads the releases again, so
  it shows the new last release, never the number of the one just made.
  The version the code says is read from the code host at most once a
  minute while the page is only read (it asks for two files); Prepare and
  Release always read it again.
- **The notes** are drafted by the kobold for the people who use the
  product: one line per change they notice, `New`, `Changed` or `Fixed`, a
  short title and one or two sentences, in English, with the same notes in
  Italian and German. The page shows them, in its language, once prepared,
  grouped by kind (New, then Changed, then Fixed), each title on a line
  with its text below; the pull requests merged are folded under one line
  with their count. The number stands large at the top, its reason below.
  The release's text has the English first, then the pull requests merged,
  each linked, then a folding `<details lang="…">` section per other
  language ([the shape](../../how-to/make-a-release.md#the-shape-of-the-notes),
  `packages/core/src/release-notes.ts`; one change's line is read in
  `release-changes.ts`, which the page uses too). Without the kobold's draft, each
  pull request is a change of its card's type (bug: Fixed, feature: New,
  otherwise Changed), in English only.
- **Past releases** show their notes in the page's language, else in
  English, grouped by kind like the coming release's when they are change
  lines. Kobble's own release notes are made here too
  ([decision 0016](../../decisions/0016-release-notes-on-github-releases.md)).
- With nothing merged since the last release, **Release now** is greyed out
  and the server refuses too.
- **After the release:** a project whose `factory.json` declares
  `release.after` has it run once the release is made, in a clean copy of
  the code at the release's tag (`<project>-factory-copies/release`,
  removed afterwards), told `FACTORY_VERSION`, `FACTORY_TAG` and
  `FACTORY_PROJECT`. Kobble's own hook refuses a tag whose `CORE_VERSION`
  is not `FACTORY_VERSION`, saying which step to fix. A line under the coming release says it runs, ran, or
  failed with its last lines and **Run again**
  ([decision 0061](../../decisions/0061-a-project-hooks-into-its-releases.md)).
  Kobble's own factory publishes the core's package with it.

## Rules that must hold

- Work reaches main only through a pull request, so the notes list it
  ([decision 0006](../../decisions/0006-work-reaches-main-through-a-pull-request.md)).
- Both POSTs are answered only from the factory's page.

## Where it lives

| Part          | Where                                                                                                                                                       |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension | `packages/server/src/extensions/releases/`: `numbers.ts`, `judge.ts`, `notes.ts`, `product-releases.ts`, `release-hook.ts`, `routes.ts`                     |
| The code host | `CodeHost.releases` in `packages/server/src/code-host.ts` (`fileOnMain` reads the version); GitHub's in `packages/server/src/extensions/github/releases.ts` |
| The notes     | `packages/core/src/release-notes.ts`                                                                                                                        |
| The page      | `packages/dashboard/src/extensions/releases/`                                                                                                               |

The routes: `GET /api/releases`, `POST /api/releases/prepare`,
`POST /api/releases`, `POST /api/releases/after` (the hook again).

## Checked and not checked

Checked by tests: the numbers, the notes and their shape
(`release-numbers.test.ts`, `releases.test.ts`, `release-notes.test.ts`),
and the release.after hook at the tag, failing and run again
(`release-hook.test.ts`).
Not checked: the kobold's judgement and its notes and translations on real
merged work, and a real release on a team's repository. Releases declares
the slots it uses, `code` and `tasks` (its repository is the one the board
names); `extension-slots.test.ts` checks that each of Kobble's extensions
reaches only the slots it declares. Releases reaches GitHub only through the
code host of the `code` slot.
