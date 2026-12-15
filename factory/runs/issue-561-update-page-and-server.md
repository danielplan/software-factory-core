# Card #561: An update can break a feature when the page updates before the server

Card: https://github.com/danielplan/software-factory-core/issues/561

## Plan (from the card)

An update must never leave an open page talking to an older server. The
factory serves the page it started with and announces that build; the page
reloads only once a server that started with the new build answers. While it
waits, a full cover says "Updating…" and nothing can be clicked; it never
gives up. No migration, nothing for a company to do.

## Done

- Server (`app/page-build.ts`): `PageFiles` reads the page's files once at
  start (again only while there is no `index.html`) and serves them from
  memory; the stream's `page` event says that build (empty when none).
  `announcingIn` sends an `updating` event before `restartFactory`.
  `sendFile` moved there from `app/server.ts` (file size limits).
- Page: `api/page-build.ts` (`nextUpdate`: none, announced, away; the
  cover lifts on a `page` event after the connection dropped; reloading
  first when the build differs), `api/live.ts` (`updating`), `app/app.tsx`
  (cover, content `inert`), `shell.updating` in en/it/de.
- Docs: `after-an-update.md`, decision 0087 (refines 0039).
- Tests: `server/test/page-build.test.ts`, `dashboard/test/page-build.test.ts`;
  `stage()` takes the page's files; two neighbouring tests adapted.

## Decisions

- The card's "_Proposed_" way (the page asks the server for its API version
  and retries) is not built: the first Tech bullet (serve the started page,
  page reloads only once the new server answers) already ends the mixed
  versions without an API version.
- The cover lifts only after the connection dropped once, so the old
  server answering right after "updating" does not lift it early.

## Checked

tsc (both), eslint on the changed files, prettier, knip, the server tests
for the page, the stream and the updates, dashboard page-build and i18n
tests, docs checks. Not looked at in a real browser by me (the factory's
check-feature does: replace the page's files under a running factory,
restart, see the cover, then the reload).

## Later

`packages/server/src/extensions/factory/builder/jobs.ts` is 301 lines
(limit 300): eslint max-lines fails on it, from before this card.

## Refactor review

Read the diff against the card and followed `PageFiles` through its two
callers (`sendFile`, the stream's `page` event) and the restart through
`announcingIn` into `assemble`. Responsibilities are clear (server: what is
served and announced; page: `nextUpdate` is a pure step, `live.ts` only wires
events); the empty `page` event keeps dev and headless factories from
leaving a cover up. No library covers it (`node:fs` read once is the
platform). Only change: `sendFile` got its missing header comment. A failed
restart after "updating" leaves the cover up, as the card asks (it never
gives up).
