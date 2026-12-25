# Settings and updates

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what can the team set in Settings, and how do the team's folder and Kobble itself stay up to date?

## Settings

Settings (`/settings`) is about the factory itself. Its sections are in six
tabs, one shown at a time, each at its own address (`/settings/<tab>`):

| Tab           | What is in it                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Connections   | where work is tracked (the board, with its columns matched to the stages), the live app, the products' keys                   |
| Stages        | the order of the stages; a clash between two is asked here                                                                    |
| AI models     | a provider and model for each visible agent; the builder's cards at once                                                      |
| Updates       | taking the newest work from GitHub, upgrading to a newer Kobble, What's new                                                   |
| This computer | the language; the desktop start                                                                                               |
| Advanced      | the factory's own programs, and every other settings group: the usage log, the team's own extensions, an extension's settings |

A settings group has a topic, its `.env` file and its fields. The team's
settings are in `factory/team.env`, in git; each person's own, with their
secrets, in `factory/settings/`, not in git (see
[the factory folder](../factory-folder.md#settings));
`general` ones: [projects](projects.md).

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
  back first and the install after the update writes it again. So is a
  `.gitignore` whose lines added here the new version has too. What the
  factory itself left in the new version's way is cleared first, and any other
  file git does not keep still stops the update, named
  ([what an update puts back and clears](what-an-update-clears.md)). After it,
  what the changes need is installed when
  their package files changed; when that brings a new Kobble, the factory
  starts again on it with the parts that ran, but only once no kobold is at
  work: while an agent is in a turn or the builder is on a card, the
  builder takes no new card, the update says "The new Kobble starts when
  the kobolds are done", and the factory starts again when all are done
  (`working` and `hold` in `packages/server/src/updates/served.ts`;
  [decision 0060](../../decisions/0060-a-new-kobble-waits-for-the-kobolds.md));
  otherwise the running products start again.
- **A newer Kobble** is upgraded by Kobble itself, as a pull request
  ([Kobble's upgrades](kobble-upgrades.md)).
- **Kobble's own factory** runs the release its `package.json` pins while its
  folder follows main: a merge changes the folder, not what runs. Settings ›
  Updates says quietly how many merged changes wait for the next release
  ([after an update](after-an-update.md#kobbles-own-factory)).
- **The factory and an open page after an update** follow the new Kobble
  by themselves: [after an update](after-an-update.md).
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
- **The usage log** (on unless the team switches it off, while only test
  users use Kobble, [decision 1006](../../decisions/1006-the-usage-log-is-on-by-default.md)):
  a record of how the factory is used, for a study, kept on each computer and
  never sent. While nothing was chosen, one line at the top of the pages says
  so, with a link to the setting; closed once, it stays away on that
  computer. A page that fills the window (a board) does not show it. Each
  line of the log says when, on which computer and with which Kobble version
  (`kobble`). Every change to an exploration is a line of JSON in a folder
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
`kobble-notes.test.ts`, `kobble-notes-release.test.ts`), the desktop start, the usage log
and its notice (`usage-log.test.ts`, `setup-team.test.ts`),
the settings tabs (`packages/dashboard/test/settings-tabs.test.ts`, on
`packages/dashboard/src/lib/settings-tabs.ts`).
