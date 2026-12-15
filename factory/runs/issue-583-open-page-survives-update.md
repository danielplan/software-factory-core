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

## Later

- `explorationsView` calls `talk()` and `runs()` twice per exploration (two small
  file reads each); not worth changing at 12–36 ms for 30.
