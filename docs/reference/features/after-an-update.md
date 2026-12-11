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
its port and waits for the new one (`restartFactory` in
`packages/server/bin/command.ts`).

## An open page

An open page shows the new Kobble by itself. The factory serves
`index.html` with `Cache-Control: no-cache` (asked for again every time)
and the built files under `assets/`, whose names carry their content's
hash, as immutable. When the page's stream of changes connects again after
the factory restarted, the factory says which build it serves; a page still
on an older one reloads itself, once per build
(`packages/server/src/app/page-build.ts`,
`packages/dashboard/src/api/page-build.ts`;
[decision 0039](../../decisions/0039-an-open-page-follows-the-update.md)).

Every answer of the factory's API says the Kobble it runs (the
`x-kobble-core` header, `packages/server/src/http.ts`). A page that cannot
read an answer says, when the two differ, to start the factory again (the
factory is older, or did not say) or to reload the page (the page is
older), instead of only that it cannot read it (`unreadable` in
`packages/dashboard/src/api/client.ts`).

## Checked

`running-kobble.test.ts`, `updates-restart.test.ts` and
`page-build.test.ts`; the page's words in
`packages/dashboard/test/unreadable-answer.test.ts`.
