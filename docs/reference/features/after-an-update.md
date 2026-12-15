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
  Kobble's own repository there is no such package, and nothing starts
  again.

Either way it waits until no kobold is at work
([decision 0060](../../decisions/0060-a-new-kobble-waits-for-the-kobolds.md)).
The factory starts again in the same window: the old process lets go of
its port and waits for the new one (`again` in
`packages/server/bin/command.ts`). One Kobble serves every project
([projects](projects.md)), so it starts again as a whole: every project's
factory stops, and the new Kobble starts them again with the parts that ran
in each (`SOFTWARE_FACTORY_RESUME_PROJECTS`).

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

`running-kobble.test.ts`, `updates-restart.test.ts` and
`page-build.test.ts` (the factory keeps serving the page it started with when
its files are replaced, and announces it; the page's cover and its reload,
in the dashboard's too); the page's words in
`packages/dashboard/test/unreadable-answer.test.ts`; the reload of a failed
file, once per build, then the notice, in
`packages/dashboard/test/stale-build.test.ts`.
