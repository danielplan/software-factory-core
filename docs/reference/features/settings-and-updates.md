# Settings and updates

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what can the team set in Settings, and how do the team's folder and Kobble itself stay up to date?

## Settings

Settings (`#settings`) is about the factory itself. Its sections are in six
tabs, one shown at a time, each at its own address (`#settings/<tab>`):

| Tab           | What is in it                                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Connections   | where work is tracked (the board, with its columns matched to the stages), the live app, the products' keys                                    |
| Stages        | the order of the stages; a clash between two is asked here                                                                                     |
| AI models     | a model for talking, one for making prototypes and one for the builder; thinking before talking and before making; the builder's cards at once |
| Updates       | taking the newest work from GitHub, upgrading to a newer Kobble, What's new                                                                    |
| This computer | the language Kobble speaks here; the desktop start                                                                                             |
| Advanced      | the factory's own programs, and every other settings group: the usage log, the team's own extensions, an extension's settings                  |

A settings group has a topic, its `.env` file and its fields. The team's
settings are in `factory/team.env`, in git; each person's own, with their
secrets, in `factory/settings/`, not in git (see
[the factory folder](../factory-folder.md#settings)).

## Updates

The sidebar shows an update row above Settings only when something needs
the team: changes ready on GitHub, an update running, or a newer Kobble.

- **The team's folder** takes the newest of its base branch from GitHub
  (what origin's HEAD points to, else the remote's default, else main:
  `packages/server/src/base-branch.ts`) without anyone using git, only when
  nothing can be lost, by itself every few minutes (on
  unless switched off). Nothing can be lost when the folder is on that
  branch, has no saved changes of its own, and no file changed here is one
  the new changes change too; a file changed here that they leave alone
  (such as the line the factory adds to `factory/.gitignore`) stays as it
  is. A `package-lock.json` changed here is the exception: npm install
  rewrites it by itself, so when the new changes change it too it is put
  back first and the install after the update writes it again (an update
  with a new Kobble always changes it). So is a `.gitignore` whose lines
  added here the new version has too: the factory's own `.gitignore` names
  everything Kobble keeps on this computer from setup and every upgrade on
  (`packages/core/src/setup/factory-ignored.ts`), so Kobble adding a line
  while it runs changes nothing. What the factory itself left in the new
  version's way is cleared first (`packages/server/src/updates/in-the-way.ts`):
  a file git does not keep that is the same as the new version's goes, and
  a run file in `factory/runs/` (a check's screenshot an older builder saved
  here, for one) is moved aside into `.git/kobble-leftovers/`; any other
  file git does not keep still stops the update, named. After it, what the changes need is installed when
  their package files changed; when that brings a new Kobble, the factory
  starts again on it with the parts that ran, but only once no kobold is at
  work: while an agent is in a turn or the builder is on a card, the
  builder takes no new card, the update says "The new Kobble starts when
  the kobolds are done", and the factory starts again when all are done
  (`working` and `hold` in `packages/server/src/updates/served.ts`;
  [decision 0060](../../decisions/0060-a-new-kobble-waits-for-the-kobolds.md));
  otherwise the running products start again.
- **A newer Kobble** is upgraded by Kobble itself, as a pull request, with
  no card and no builder (the upgrade needs no judgement). Every hour the
  factory looks for a release newer than the one `package.json` pins, and
  for the pull request from its branch, `kobble/upgrade-<version>`. Where
  the team's updates come by themselves (the switch above), Kobble starts
  the upgrade without a press; otherwise the sidebar shows the new version
  and **Upgrade** starts it. In a working copy of its own next to the
  owner's checkout (like the builder's, so the owner's files are never
  touched), on that branch from the latest base branch, it pins the
  release in every section of `package.json` that names it, takes the old
  release out of `package-lock.json` (npm keeps the commit a lock names for
  a git dependency even after the pin moved), runs `npm install`, then
  `npm install --package-lock-only` so the lock file is whole (with the old
  packages on disk npm can leave one the new Kobble needs out, and every
  `npm ci` after the merge refuses: Coval's 0.15.11 upgrade), and stops
  when Kobble installed is still not the pinned one, so an old Kobble never
  runs the upgrade, then the new release's `npx software-factory upgrade`, then the
  project's own `upgrade.after` hook when its `factory.json` declares one
  (told `FACTORY_UPGRADE_FROM` and `FACTORY_UPGRADE_TO`; what it changes,
  a change-log row the team's git hooks ask for, say, goes with the
  upgrade; when it fails the upgrade stops before the push;
  [decision 0061](../../decisions/0061-a-project-hooks-into-its-releases.md));
  it commits and pushes through the project's git hooks, and opens the pull request with what the upgrade said; what it
  leaves under "Needs you" is done on that branch. The branch is the same
  on every computer: a pull request already there is taken instead, and a
  push refused because another computer pushed it meanwhile ends with that
  one's pull request. An upgrade that stopped says why in the sidebar and
  waits for **Try again**; a pull request closed without merging is not
  made again. The row shows while the upgrade runs, when it stopped, and
  while its pull request waits to be merged. Where updates come by
  themselves Kobble also merges the pull request, its own or one another
  computer made; a merge the code host refuses is said in the sidebar and
  tried again at the next look or on **Try again**
  ([decision 0057](../../decisions/0057-kobble-updates-with-nobody-doing-anything.md)).
  Once merged, this computer takes it at once and every other one with its
  next update, as above: installed, and the factory started again on it, so
  a release reaches every factory with nobody doing anything
  (`packages/server/src/updates/self-upgrade.ts`,
  `packages/server/src/updates/kobble-release.ts`;
  [decision 0021](../../decisions/0021-kobble-upgrades-itself.md)).
- **An open page after an update** shows the new Kobble by itself. The
  factory serves `index.html` with `Cache-Control: no-cache` (asked for
  again every time) and the built files under `assets/`, whose names carry
  their content's hash, as immutable. When the page's stream of changes
  connects again after the factory restarted, the factory says which build
  it serves; a page still on an older one reloads itself, once per build
  (`packages/server/src/app/page-build.ts`,
  `packages/dashboard/src/api/page-build.ts`;
  [decision 0039](../../decisions/0039-an-open-page-follows-the-update.md)).
- **What's new in Kobble** shows what each version changed, in the
  person's language (else in English): the notes of Kobble's GitHub
  releases, read through the code host of the `code` slot after each look
  for a newer Kobble, joined with the copy the installed Kobble carries
  (`release-notes.json`, made at release), so they show offline too. A
  newer version, and one in between, is shown as on its way
  ([decision 0016](../../decisions/0016-release-notes-on-github-releases.md)).

## Smaller settings

- **The desktop start** (This computer): a file on the desktop that opens
  the factory with a double-click (`.cmd` on Windows, `.command` on macOS),
  for people who do not use a terminal.
- **The usage log** (off by default): a record of how the factory is used,
  for a study. Every change to an exploration is a line of JSON in a folder
  next to the project; each prototype change is a patch and, when it is
  opened, a picture at a computer's and a phone's width. The Expert is in
  it too: each point it posted (with its area and the notes folded under
  it), what the team did with a point (fixed or kept, with why), house
  rules proposed or confirmed, the "jumps in" box, and each concept card
  put on the board. So is each variant of a prototype chosen over the
  others, with who chose it (`variant-chosen`), and each going back to an
  earlier version of a prototype (`version-restored`), and the newest main
  brought into a prototype before it starts (`main-brought-in`) or given up
  on a clash (`main-not-brought-in`).

## Where it lives

| Part          | Where                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Settings      | `packages/dashboard/src/app/settings-page.tsx`, `packages/dashboard/src/features/settings/`; groups in `packages/core/src/settings/` |
| Updates       | `packages/server/src/updates/`, `packages/dashboard/src/features/updates/`                                                           |
| What's new    | `packages/core/src/release-notes.ts`, `packages/server/src/updates/kobble-notes.ts`, `release-notes.json`                            |
| Desktop start | `packages/server/src/desktop-start.ts`                                                                                               |
| Usage log     | `packages/server/src/kobble/usage-log.ts`, `packages/server/src/kobble/usage-pictures.ts`                                            |

## Checked and not checked

Checked by tests: updates and their safety (`project-updates.test.ts`,
`updates-served.test.ts`), what's new (`release-notes.test.ts`,
`kobble-notes.test.ts`, `kobble-notes-release.test.ts`), the desktop start, the usage log,
the settings tabs (`packages/dashboard/test/settings-tabs.test.ts`, on
`packages/dashboard/src/lib/settings-tabs.ts`).
