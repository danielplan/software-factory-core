# Card #583: An open page survives Kobble's self-update, and the explorations list loads quickly

Card: https://github.com/danielplan/software-factory-core/issues/583

## Plan and checks

1. The explorations list settles only explorations still being explored
   (`settleExplorations`, `hand-off-seen.ts`). The slow part was the board
   read (`cards.list()`, over the network) that every done exploration with
   remembered cards caused. Check: `explorations-list-speed.test.ts` (a done
   exploration never reads the board; a list with 30 explorations answers in
   under 200 ms).
2. A failed file of the page (`vite:preloadError`) reloads the page once per
   build id, then shows one line with a Reload button
   (`api/stale-build.ts`, `app/stale-notice.tsx`; words in `shell.stale.*`,
   en/it/de). Replaces the 60 s throttle in `main.tsx`. Check:
   `stale-build.test.ts`.
3. `layoutKernel` no longer keeps a failed load for good (a retry tries again).

Not built: the optional "reload at the next navigation when live updates show
a new build": the live stream already reloads a page on another build
(`api/page-build.ts`, decision 0039). No lazy routes exist in the router, so
"a failed lazy route" is the same event as the other lazy loads (diagrams,
canvas layout).

## Reach

- The notice sits in `App` (`app.tsx`) over every page; it shows only after a
  second failure from the same build.
- `settleExplorations` is also used by the exploration page (`GET
/api/kobble/exploration`), which asks for one open exploration at a time:
  unchanged. A done exploration's page no longer reads the board.
- `layoutKernel` users: the exploration board and the System map.

## Profile of the list

With 30 explorations (about 8 open, boards copied from the example) the list
answers in 12-36 ms with the local cards, the single exploration in 16 ms. The
3 s on the owner's computer was the board read; what remains per exploration
is two small file reads (talk, board), nothing worth changing.

## Not looked at

The notice on screen in the browser: a started page cannot outlive a command
in this session, so only its code, words and tests were checked.

## Refactor review

Reviewed the diff against the card and its callers (`main.tsx` → `watchFailedFiles`,
`App` → `StaleNotice`, `settleExplorations` and its two callers, `layoutKernel`).

- **Fixed (a defect):** when several files of one build fail together, the second
  event found the build already remembered and showed the notice while the page
  was reloading. `watchFailedFiles` now keeps that it is reloading and swallows
  the others; test "files failing together reload once and show no notice
  meanwhile". The existing once-per-build test now reopens the page with the
  same tab storage, as a real reload does.
- No other change: the helpers are small and local, no library is added (Vite's
  own event is the standard), and `page-build.ts` (reload for the build the
  factory serves) and `stale-build.ts` (reload for a failed file) stay apart
  because they answer different events.

## Result (feature check)

**Built:** a failed file of the page reloads it once per build, then one line
"Kobble was updated." with a Reload button (en/it/de); the explorations list
settles only open explorations; `layoutKernel` retries after a failed load.

**How to try it:** open Explorations at a page that runs this branch's code
(the dev page; the demo server's built `dist` was from main and does not
have the notice yet). In the console run
`window.dispatchEvent(new Event("vite:preloadError", {cancelable: true}))`:
the page reloads once at the same address; run it again and the notice shows.

### Journeys

1. **A person with an open page meets a missing file (first time).** Steps: open
   `/explore`, the page's file fails (the `vite:preloadError` event). Happened:
   the page reloaded once, quietly, at `/explore`, sessionStorage kept the build
   (`kobble.reloaded-from`), no notice, no console error from the page.
2. **The same tab meets a missing file again.** Steps: after the reload, the event
   again. Happened: no second reload (a marker set on the page survived), one
   line at the top: "Kobble was updated." and a **Reload** button. Clicking
   Reload reloaded the page and the notice was gone.
   ![the notice](factory/runs/issue-583-stale-notice.png)
3. **The notice in other languages and on a phone (375 px).** Steps: Settings ›
   This computer › Deutsch / Italiano, then the event on `/explore`. Happened:
   "Kobble wurde aktualisiert. [Neu laden]" and "Kobble è stato aggiornato.
   [Ricarica]", each on one line, fitting the width. Language set back to the browser's after.
   ![German on a phone](factory/runs/issue-583-notice-de-phone.png)
   ![Italian on a phone](factory/runs/issue-583-notice-it-phone.png)
4. **A real failed lazy file (in reach, not in the card): the layout engine
   of the exploration board.** Steps: block the engine's file in the browser, open
   Board gallery (`/explore/X-6`), then unblock it and go to the list and into
   the board again without reloading. Happened: blocked, the board draws without
   its layout (nodes stacked, as before this change; the dev page never sends
   `vite:preloadError`, so no notice there); after unblocking the board laid
   out normally: the failed load is no longer kept (`layoutKernel` retry).
   ![blocked](factory/runs/issue-583-board-elk-blocked.png)
   ![after retry](factory/runs/issue-583-board-after-retry.png)
5. **A person opens the explorations list, then a done exploration and an open
   one (in reach, not in the card).** Steps: Explorations, open "1 handed off · 1
   dropped", open "Show the delivery day in the basket" (done, #44). Happened:
   4 open cards as before, the done rows with their card number and "Dropped",
   the done exploration's board and its "Handed off as #44" showed; the list's
   answer took 4–66 ms (curl, 3 runs), the single exploration the same.
   No failed requests.
   ![the list with done ones](factory/runs/issue-583-explore-done.png)
   ![a done exploration](factory/runs/issue-583-explore-done-page.png)

### Not checked

- **The real built page:** the demo server's `dist` was built from main (it still
  has the 60 s throttle, no notice), and a started page cannot be rebuilt here.
  So the notice was reached by sending Vite's own event to the page, and the
  event itself being fired by Vite for a missing chunk of a built page is Vite's
  documented behaviour, not seen here. The unit tests cover the logic.
- **The 3 s:** it came from reading the board over the network for each done
  exploration; the demo board is on this computer, so only the 4–66 ms could be
  measured. The test with about 30 explorations (done ones never read the board) passes.
- **Compared with main:** not side by side; nothing in the list's look changed
  in the diff.

### Fixed while checking

Nothing.

### Noticed

- The console shows "`<button>` cannot be a descendant of `<button>`" on every
  page: Sprocket's closed dock (`SprocketAsk`) puts the kobolds' face button inside
  the "Ask anything" button. Not in this branch's diff.

## Later

- On a phone the notice covers the header's menu button until it is dismissed
  by Reload; short and with its own button, so left as it is.
- `explorationsView` calls `talk()` and `runs()` twice per exploration (two small
  file reads each); not worth changing at 12–36 ms for 30.

## Learnings

Written in `docs/reference/lessons/the-open-page.md` (new, listed in the lessons
index). Suggestion for the factory core: none beyond it, it is already core.
