---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# An open page follows a factory update

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

After each factory update the browser kept the old `index.html`, which
loads the old code: on one team's factory a page loaded `index-BuGunPo1.js`
while the factory served `index-BMa7Q9NG.js`. The old code then read the
new factory's answers and the page said they "cannot be read" until the
team reloaded it by hand. The factory served its page with no cache rule,
so the browser chose by itself how long to keep it.

## Considered Options

- Ask the team to reload after an update.
- Cache rules only: `index.html` asked for again every time, the hashed
  files kept for good.
- Cache rules, and a page left open while the factory was updated
  reloads itself once.

## Decision Outcome

Chosen: cache rules, and an open page reloads itself once.

- `index.html` (and every page address, which answers with it) is served
  with `Cache-Control: no-cache`; the built files under `assets/`, whose
  names carry their content's hash, with
  `public, max-age=31536000, immutable`. Other files are asked for again.
- When the page's stream of changes (`/api/events`) connects, the factory
  sends a `page` event with the build it serves: the code its
  `index.html` loads. A page whose own code is another build reloads
  itself, at most once per build (remembered for the tab), so a page never
  loops. The development server's page, which loads its sources, never
  reloads by itself.

### Consequences

- Good, because an update shows on every open page without anyone
  pressing reload, and a newly opened page is always the current one.
- Good, because the hashed files are fetched once per version.
- Bad, because a page reloads while someone may be typing in it; an
  update restarts the factory, so the page was cut off anyway.

## More Information

[Settings and updates](../reference/features/settings-and-updates.md).
