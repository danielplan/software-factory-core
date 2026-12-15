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

## Result (check-feature)

**What was built:** the server keeps the page it started with in memory and
announces that build; before it restarts it sends an `updating` event; an open
page covers itself with "Updating…" (nothing behind it can be clicked or
focused) and reloads or lifts the cover only once a server that started
afterwards answers.

**How to try it:** under a running factory, rebuild the page
(`npm --prefix packages/dashboard run build`): the running server still
serves and announces the old build. Start an update that restarts the factory
with a page open: the cover comes up, stays while the server is away and lifts
(or the page reloads once, when the new server has another build).

### Journeys

How the update was made: Kobble's demo server cannot restart itself (no
`restartFactory`), so the restart was played in the browser: the page's own
files came from the rebuilt `dist`, its `/api/events` stream was scripted at
network level (`updating`, then connection refused, then an answer with the
same or another build) and all other `/api` calls went to the real server.

1. **A person works, then the page is updated under it (server half).**
   Steps: open the page from the running server (build `index-BBApleoV.js`),
   rebuild the page's files on disk (the old files are gone, a new
   `index-MqByvPdb.js` is there), ask the same running server for `/`, the
   old asset and `/api/events`. Happened: it still served the old
   `index.html` and old asset (200) and announced the old build; the new
   file's path answers with `index.html` (not part of what it started with).
2. **A person creates an exploration before the update.** Steps: Explorations,
   New exploration. Happened: X-6 opened, all `/api` calls 200. The two
   console errors (a `<button>` inside a `<button>` in Sprocket's closed bar)
   are from before this branch.
   ![normal page](factory/runs/issue-561-normal.png)
3. **The factory says it restarts and is away.** Steps: `updating` event, then
   the stream refuses connections for 12+ seconds, mouse clicks on the sidebar,
   Tab and Enter. Happened: a full cover with a spinner and "Updating…";
   the address did not change, focus stayed on the page's body, the content
   behind it is `inert`; the cover was still there after the 12 seconds and
   many refused retries (it does not give up).
   ![cover](factory/runs/issue-561-cover.png)
   ![cover on the built page](factory/runs/issue-561-updating-real-page.png)
4. **The old server answers right after "updating".** Steps: a `page` event
   straight after `updating`, before the connection dropped. Happened: the
   cover stayed (it lifts only after the connection dropped once).
5. **The new server starts with the same build.** Steps: stream answers again
   with the page's own build. Happened: the cover lifted, the document was not
   reloaded, no cover left, the page worked (clicks, navigation).
6. **The new server starts with another build.** Steps: same, but the stream
   announces `index-NEXT.js`. Happened: the cover stayed while the server was
   away, then the page reloaded exactly once (one document request, the
   per-build marker set, no loop) and showed no cover.
7. **A person creates an exploration after the update.** Steps: from the
   reloaded page, Explorations, New exploration. Happened: it opened
   (X-6), no cover, no failed requests.
   ![after the update](factory/runs/issue-561-after-update.png)
   The "window seems closed" line in this picture comes from my scripted
   stream, which closes after every answer; a real stream stays open.

Also run: the server and dashboard `page-build` tests (12 pass).

### Not checked

- A real restart of the factory through an update (the demo server has no
  restart; the stream was scripted instead, the server's announcing is
  covered by `server/test/page-build.test.ts`).
- The cover in Italian and German (the words are in the catalogue; the
  i18n tests pass) and at a phone's width.
- The card's "proposed" way (the page asks for the server's API version) was
  not built, by the builder's decision above.

### Later

- If the restart fails after "updating" (the old server then keeps running
  and its stream never drops), the cover stays until the page is reloaded by
  hand. The card asks for a cover that never gives up, so this is as asked;
  worth a line to the owner.
- `packages/server/src/extensions/factory/builder/jobs.ts` is 301 lines
  (above, from before this card).

## Knowledge base

Lessons: `trying-kobble-in-a-copy.md` (a running factory keeps its page),
`checking-the-core.md` (types only stripped). Already written in the
build: `after-an-update.md`, decision 0087.
