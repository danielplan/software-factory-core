# Shipping (releases)

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does Shipping turn what was merged into a numbered release with notes, and show it rolling out?

## What it does

**Parcel** keeps the next version of the product ready to ship; the team
only decides when it goes out. The Shipping page (`/shipping`) holds it in
one box: the number, why, the notes, and **Ship**. A release is GitHub's
own: a tag `v<x.y.z>` and a GitHub release on it with the notes; past ones
are read back from GitHub. It is one release for the whole repository, and
needs a connected repository whose account may create tags and releases.

- **The last release** is the highest `vX.Y.Z` tag; tags of other shapes are
  ignored. A pull request is merged since then when its merge commit is
  among the commits since that tag.
- **Packing.** Parcel looks every two minutes whether something new was
  merged, and packs once two looks in a row found the same, so several
  merges close together are packed once; opening the page packs what is not
  packed yet, in the background. It asks a kobold whether people have to do
  something (or something they relied on changes or goes away), with a
  reason line, and drafts the notes in the same answer. What it packed is
  kept on this computer with the main branch's commit it was made for
  (`factory/settings/release-packed.json`, never in git), so the page shows
  it at once. Another commit on main makes it old: the page shows the old
  notes with the new pull requests listed from their cards while Parcel packs
  again.
- **Shipping never waits for the AI.** Without its answer, the number and the
  notes come from the cards.
- **What ships is what was shown.** The page names exactly what it shows, and
  **Ship** is refused when that changed since ("This changed since you
  looked"). The tag goes on the commit shown, or on the commit that raised
  the version.
- **Changes in words.** "Say more about the first one" rewrites the notes;
  what was asked, and a number typed, stay when something new is merged, as
  long as the number is still allowed. Both go away once it ships.
- **The number** and the reason beside it: see
  [release numbers](release-numbers.md).
- **The notes** are for the people who use the product: one line per change
  they notice, `New`, `Changed` or `Fixed`, a short title and one or two
  sentences, in English, with the same notes in Italian and German. The box
  shows them in the page's language, a chip per kind; the pull requests
  merged are folded under it, and so is **What happens when you ship**.
  The release's text has the English first, then the pull requests merged,
  each linked, then a folding `<details lang="…">` section per other
  language ([the shape](../../how-to/make-a-release.md#the-shape-of-the-notes),
  `packages/core/src/release-notes.ts`; one change's line is read in
  `release-changes.ts`, which the page uses too). Without the kobold's draft, each
  pull request is a change of its card's type (bug: Fixed, feature: New,
  otherwise Changed), in English only.
- **Shipped** lists the past releases, each with the two main things it
  brought, "Something to do" when it raised more than the last number, and
  its notes folded; the latest six, then all. Kobble's own release notes are
  made here too
  ([decision 0016](../../decisions/0016-release-notes-on-github-releases.md)).
- With nothing merged since the last release the box says "Nothing new to
  ship", and the server refuses too.
- **After the release:** GitHub's workflows and the project's own hook
  roll it out: see [rolling out](rolling-out.md).

## Rules that must hold

- Work reaches main only through a pull request, so the notes list it
  ([decision 0006](../../decisions/0006-work-reaches-main-through-a-pull-request.md)).
- Parcel never ships by itself. The POSTs are answered only from the
  factory's page.

## Where it lives

| Part          | Where                                                                                                                                                                             |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension | `packages/server/src/extensions/releases/`: `numbers.ts`, `pack.ts` (what Parcel keeps), `judge.ts`, `coming.ts`, `ship.ts`, `notes.ts`, `release-hook.ts`, `routes.ts`           |
| The code host | `CodeHost.releases` in `packages/server/src/code-host.ts`; GitHub's in `packages/server/src/extensions/github/releases.ts` and `release-runs.ts` (the workflows a release starts) |
| The notes     | `packages/core/src/release-notes.ts`                                                                                                                                              |
| The page      | `packages/dashboard/src/extensions/releases/`                                                                                                                                     |

The routes: `GET /api/releases`, `POST /api/releases` (ship), and the POSTs
`/api/releases/number`, `…/change`, `…/runs/again` and `…/after`.

## Checked and not checked

Checked by tests: the numbers, the notes and their shape
(`release-numbers.test.ts`, `releases.test.ts`, `releases-packing.test.ts`,
`release-notes.test.ts`), GitHub's runs with a stand-in
(`release-runs.test.ts`),
and the release.after hook at the tag, failing and run again
(`release-hook.test.ts`).
Not checked: the kobold's judgement and its notes and translations on real
merged work, a real release on a team's repository, and its workflows. Releases declares
the slots it uses, `code` and `tasks` (its repository is the one the board
names); `extension-slots.test.ts` checks that each of Kobble's extensions
reaches only the slots it declares. Releases reaches GitHub only through the
code host of the `code` slot.
