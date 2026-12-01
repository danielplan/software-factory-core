# Settings and updates

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what can the team set in Settings, and how do the team's folder and Kobble itself stay up to date?

## Settings

Settings (`#settings`) is about the factory itself. Its sections are in six
tabs, one shown at a time, each at its own address (`#settings/<tab>`):

| Tab           | What is in it                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Connections   | where work is tracked (the board, with its columns matched to the stages), the live app                                       |
| Stages        | the order of the stages; a clash between two is asked here                                                                    |
| AI models     | a model for talking, one for making prototypes and one for the builder; thinking before talking; the builder's cards at once  |
| Updates       | taking the newest work from GitHub, a newer Kobble's pull request, What's new                                                 |
| This computer | the language Kobble speaks here; the desktop start                                                                            |
| Advanced      | the factory's own programs, and every other settings group: the usage log, the team's own extensions, an extension's settings |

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
  unless switched off). After it, what the changes need is installed when
  their package files changed; when that brings a new Kobble, the factory
  starts again on it with the parts that ran; otherwise the running products
  start again.
- **A newer Kobble** comes as a pull request, without the factory: the
  project's GitHub Action, `.github/workflows/kobble-upgrade.yml` (a file the
  core owns, written by setup and every upgrade:
  `packages/server/src/upgrade-workflow.ts`), looks once a day for a
  release newer than the one `package.json` pins, and can be started by
  hand under Actions. When there is one and no pull request for it yet
  (open, merged or closed), it pins it, runs `npm install` and
  `npx software-factory upgrade`, and opens a pull request from
  `kobble/upgrade-<version>` with what the upgrade said; what it leaves
  under "Needs you" is done on that branch. The branch name is the same
  for every run, so there is never a second one; nothing goes on the board
  and the builder is not asked. With GitHub's own token the repository must
  allow Actions to create pull requests (Settings › Actions › General), the
  pull request starts no other workflow, and a change to a file in
  `.github/workflows` is left out (the pull request says so); a token in the
  secret `KOBBLE_UPGRADE_TOKEN` (contents, pull requests and workflows)
  does all of it. Once merged, every computer takes it with its next update,
  as above. The factory only follows it: every hour it looks for a newer
  release and the pull request from its branch on the code host, and the
  sidebar shows a row only while that pull request waits to be merged
  (`packages/server/src/updates/kobble-release.ts`;
  [decision 0019](../../decisions/0019-kobble-upgrades-come-from-a-github-action.md)).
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
  opened, a picture at a computer's and a phone's width.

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
