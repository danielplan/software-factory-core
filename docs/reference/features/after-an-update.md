# After an update

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Settings and updates](settings-and-updates.md)

**Type:** Reference · Answers: how do the factory and an open page come to run the new Kobble an update installed?

## The factory starts again on the new Kobble

A running factory keeps the code it started with in memory, while an
install replaces the files around it. Left running, it would serve the new
page (read from disk) with its old answers, which the page cannot read. So
the factory starts again on the new Kobble:

- after an update whose package files pin a new Kobble, once it is
  installed ([settings and updates](settings-and-updates.md#updates));
- after any update, and when an update finds nothing new, once the Kobble
  on disk around its code (the `software-factory` package in the project's
  `node_modules`) is no longer the one it runs: a pull and an install by
  hand brought it (`packages/server/src/updates/running-kobble.ts`,
  `whenCurrent` in `packages/server/src/updates/served.ts`). Run from
  Kobble's source (the source command below) there is no such package, and
  nothing starts again.

A change merged to main never starts the factory again by itself, nor
rebuilds its page: only a new Kobble does (an update that changed
`package.json`, or a Kobble on disk that is not the one running).

Either way it waits until no kobold is at work
([decision 0060](../../decisions/0060-a-new-kobble-waits-for-the-kobolds.md)).
The factory starts again in the same window, and leaves nothing behind. The
process started in the window is only a supervisor
(`packages/server/src/supervisor.ts`): it runs Kobble as a worker with a
channel to talk over. To start again, the worker lets go of its port and its
products, tells the supervisor what to start the next one with and ends
(`again` in `packages/server/bin/run-factory.ts`), and the supervisor starts
the next. However many updates run, there is one supervisor and one Kobble;
Ctrl+C or closing the window stops the worker, then the supervisor. A worker
that ends without asking to start again ends the supervisor too. On start,
Kobble stops what earlier versions left: Kobbles of the same folder and port
that no longer serve (`old-kobbles.ts`; the window's own chain is never
touched) and GitHub relays whose port nobody listens on any more, or that no
program started any more (`relay-leftovers.ts`). The relay itself runs in a process group of its own,
and stopping it ends the whole group, by force after a few seconds
(`github-cli.ts`, `relay-stop.test.ts`): `gh` starts the `gh-webhook`
extension, which would otherwise live on and forward every event twice. One Kobble serves every project
([projects](projects.md)), so it starts again as a whole: every project's
factory stops, and the new Kobble starts them again with the parts that ran
in each (`SOFTWARE_FACTORY_RESUME_PROJECTS`).

## Kobble's own factory

Kobble's own factory (the hub, started in this repository) runs the release
this repository pins in its root `package.json`, like every other project,
and not the source around it ([decision 0097](../../decisions/0097-kobbles-own-factory-runs-the-release-it-pins.md)).
Its folder follows main, which changes what the builder starts every card
from and nothing that runs. A release reaches it the usual way: the upgrade
pull request, its merge, the install, the wait for the kobolds, the restart.

- `npx software-factory . --port 4330` here starts the release
  (`node_modules/software-factory`). The release loads its own bundled
  packages, never the workspace's `@software-factory/*`. The factory
  starts again through the same command, so it comes back on the release
  even when the folder holds newer code.
- `npx software-factory-source . --port 4330` runs the source, for
  developing and trying out Kobble. It is the only command the workspace's
  server declares (`packages/server/package.json`;
  `packages/server/test/source-command.test.ts`), so `software-factory` can
  only be the release.
- Settings › Updates says quietly how many changes are merged since the
  running release (`unreleasedChanges` in
  `packages/server/src/updates/running-kobble.ts`: the pull requests merged
  since the `v<version>` tag), with no button and no row in the sidebar.

## An open page

An open page shows the new Kobble by itself, and never talks to an older
factory. The factory serves `index.html` with `Cache-Control: no-cache`
(asked for again every time) and the built files under `assets/`, whose
names carry their content's hash, as immutable. It reads the page's files
once, when it starts, and serves those from memory: an update replaces the
files on disk before the factory starts again, and the factory still
running must not serve (or announce) the new page with its old answers
(`PageFiles` in `packages/server/src/app/page-build.ts`,
[decision 0087](../../decisions/0087-the-factory-serves-the-page-it-started-with.md)).

When the page's stream of changes connects, the factory says which build it
serves (a `page` event); a page still on an older one reloads itself, once
per build (`packages/dashboard/src/api/page-build.ts`,
[decision 0039](../../decisions/0039-an-open-page-follows-the-update.md)).
Because the factory announces the page it started with, that happens only
once a factory that started with the new build answers.

A page also asks for files later (the diagrams, the canvas layout), whose
names change with every build. When one is gone because Kobble was rebuilt
(Vite's `vite:preloadError`), the page reloads itself once, quietly, at the
same address; the tab remembers the build it reloaded from, so a build that is
really broken cannot loop. A second failure from the same build shows one
line, "Kobble was updated.", with a **Reload** button, never an endless
wait (`packages/dashboard/src/api/stale-build.ts`, `StaleNotice` in
`packages/dashboard/src/app/stale-notice.tsx`).

Before the factory starts again it sends an `updating` event. Open pages
cover themselves: "Updating…" over everything, nothing can be clicked
(`App` in `packages/dashboard/src/app/app.tsx`). The cover lifts when a
factory answers again after the connection dropped, the page having
reloaded first if that factory serves another build. It never gives up: if
the new factory never comes up, the cover stays.

Every answer of the factory's API says the Kobble it runs (the
`x-kobble-core` header, `packages/server/src/http.ts`). A page that cannot
read an answer says, when the two differ, to start the factory again (the
factory is older, or did not say) or to reload the page (the page is
older), instead of only that it cannot read it (`unreadable` in
`packages/dashboard/src/api/client.ts`).

## Checked

`supervisor.test.ts` (three restarts leave one supervisor and one worker),
`old-kobbles.test.ts` and `stale-relays.test.ts` (what is stopped, what stays),
`running-kobble.test.ts` (and the count of unreleased changes),
`updates-restart.test.ts` (a merge to main restarts nothing),
`updates-unreleased.test.ts`, `source-command.test.ts` and
`page-build.test.ts` (the factory keeps serving the page it started with when
its files are replaced, and announces it; the page's cover and its reload,
in the dashboard's too); the page's words in
`packages/dashboard/test/unreadable-answer.test.ts`; the reload of a failed
file, once per build, then the notice, in
`packages/dashboard/test/stale-build.test.ts`.
