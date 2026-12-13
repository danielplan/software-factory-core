# Normal page addresses instead of # (card #459)

## Request

[Card #459](https://github.com/danielplan/software-factory-core/issues/459),
agreed plan on the card (exploration X-10). Every page has a normal address
(`/explore/X-17`, `/build`, `/personas/…`); old `#` links are not forwarded
(they open Home); an address no page knows, a removed extension's page, or a
known page whose thing is gone shows "There's no page at …" with Go to Home;
every link the factory writes uses the normal address.

## What was built

- **Router.** `app/app.tsx` uses `BrowserRouter` (was `HashRouter`).
  `app/router.tsx` drops the `MOVED` routes and `Moved`; the frame shows
  `NoPage` (`components/layout/no-page.tsx`) when `placeShown` gives no place;
  `TeamPageOf` of a removed extension shows `NoPage why="extension"`.
- **Addresses.** `lib/routes.ts`: `placeOf` reads the path and returns `null`
  for an address no page has (`/` is Home; anything after `#` is ignored, so
  `/#/explore/X-17` is Home); `placeShown` returns `null` for a removed
  extension's page; `noPageWhy` says "extension" or "link". `MOVED`,
  `movedHash` and `pathOf` are gone.
- **A thing that is gone.** The server answers `404` for it: `NotFound`
  (extends `Refused`) and `statusOf` in `server/src/refused.ts`, used by
  `answerApi`; thrown for an exploration, a persona and a test that are not
  there. The page's `RequestProblem.missing` / `useRead`'s `missing` turn that
  into `NoPage` (exploration, persona, test pages).
- **Links the factory writes** use `/page`: Home, the board place, Sprocket's
  hand-offs and moves (`support-plug.ts`, `support*.ts`, `useSprocketMoves`
  navigates to the address as is), signals, releases, personas, testing,
  explorations, the "Settings" link in messages (`Markdown` renders a link
  starting with `/` as a router link, others open in a new tab).
- **Words.** `shell.noPage.*` in English, Italian and German.
- **Server.** It already sends the page for any address that is not `/api` or
  a file (`server.ts`); the assets are served from `/`, so deep addresses work.
- **Docs.** `docs/reference/conventions/page.md` (the rule), the feature
  pages, design system, the lesson and the tutorial, `support-kobold.md` guide.

## Checks

- `dashboard/test/routes.test.ts`: each page's normal address opens that page;
  old `#` addresses open Home; no page for unknown addresses, a removed
  extension's page; `noPageWhy`.
- `server/test/page-addresses.test.ts`: `/explore/X-17`, `/build`,
  `/personas/mia/tests`, an unknown address answer with the page; a file and
  `/api/...` answer as before.
- `personas`, `explorations`, `testing` server tests: a thing that is gone is 404.
- Type check, lint, format and the dependency borders pass.

## Not done / not looked at

- No screenshot of the no-page screen: this session cannot keep a server
  running beside the browser.
- Prototype "Opens at: #page" (for other apps that keep pages after a `#`)
  is unchanged: it is for the made product's own pages, not Kobble's.
- Migration: none; nothing a company writes held a `#` address of Kobble.

## Refactor review

Reviewed the diff against the card: `routes.ts` (one place for "which page, is
it there, why not"), `router.tsx` (the frame decides no-page; the team page's
own fallback is defensive and cannot be reached, kept for the types),
`NoPage`, the 404 path (`NotFound`/`statusOf` in `refused.ts` → `RequestProblem.missing`
→ `useRead`), and the link writers. No home-made code replaced by a library
(React Router's standard browser mode is used). No change made: nothing found
that is a defect or worth its risk here.

### Later

- `server/src/app/app-api.ts` has its own small `NotFound`/`statusOf` (with a
  400 for `Asked`) beside the core's `refused.ts`; they could share one when
  that surface is next changed.
- `reach.test.ts` still writes a phone link with a `#` (harmless).

## Result

Checked in the running page (the example company, `http://127.0.0.1:5173/`)
against the card; it holds up. No change needed.

**Tried**

- Sidebar links are normal addresses (`/home`, `/explore`, `/build`,
  `/personas`, …); clicking an exploration opens `/explore/X-1`; typing or
  reloading that address and going back both land on the right page.
- `/explore/X-999` and `/personas/nobody` (a thing that is gone), `/nothing/here`
  (unknown): "There's no page at …" with "The link may be wrong." and a
  **Go to Home** button that leads to `/`. `/team/ghost` (a removed
  extension's page) says "The extension that brought this page is gone."
- An old `/#/explore/X-1` opens Home, not forwarded.
- No link in the page's anchors has a `#`.
- Tests: `routes.test.ts` and `page-addresses.test.ts` pass (10 of 10).

**Screenshots**: `issue-459-home.png`, `issue-459-explore-list.png`,
`issue-459-explore-open.png`, `issue-459-unknown.png` (caught while the
screen fades in), `issue-459-persona-gone.png`, `issue-459-gone.png`.

**Not tried**: a phone's width, the other languages on screen (the words are in
all three catalogues), and the factory's own links in Sprocket/phone/code-host
cards (their tests cover the addresses; no live card to open).

### Later

- On an old `/#/explore/X-1` link the address bar keeps the `#` while Home
  shows, until the person clicks anything; not forwarding was the plan.
- A gone exploration's no-page screen has no sidebar, because the exploration
  page is full screen by design; Go to Home is the way out, as the card says.
- The browser console shows a "button inside a button" warning from
  Sprocket's bar (`Ask anything` with the face button); it is not in this
  branch's changes.
