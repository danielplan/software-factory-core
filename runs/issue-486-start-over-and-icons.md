# Bigger, Open and Start over as icons; Start over rebuilds the demo data (card #486)

## Request

[Card #486](https://github.com/danielplan/software-factory-core/issues/486):
Bigger, Open in a new tab and a new Start over are small icon buttons
together in the prototype picture's corner. Start over rebuilds the
prototype's data from the demo (`prototype.reset` in `factory/factory.json`).
The box's bottom row keeps Pick this way and Show on your phone.

## First look

The problem is there: Bigger was a pill with text, Open sat in the box's
bottom row, there was no reset and no `reset` key in the company file.

## Decisions (the card left them to the builder)

- Icons: Maximize2, ExternalLink, RotateCcw. Words in `explore.bigger`,
  `explore.openInTab`, `explore.startOver` (en, it, de: "Größer", "In neuem Tab
  öffnen", "Neu beginnen", "Più grande", "Apri in una nuova scheda",
  "Ricomincia"). `explore.board.versions.open` is gone, unused.
- No question before Start over (the card's proposal): it is demo data.
- `reset` is a start command with fresh data, like `start` (prints
  `FACTORY_URL`): Start over ends what runs, runs `stop`, then runs `reset` in
  the place of `start`. So Coval's `reset` is `start --reseed`, and Kobble's
  own is the same command as its start (it already makes a fresh demo each
  time).
- In the Bigger panel's header the row has Open and Start over, no Bigger
  (it is open). Start over from the panel closes the panel; the card shows
  its starting state, so the frame comes back on the start page.
- The made-up world of a situation (the situations switch) is not reset by
  Start over: it is shared by the exploration's other prototypes.
- Migration for 0.15.34 (version raised): a factory with a start and no
  reset is told in a line; the upkeep card files the rest.
- mode.ts, routes.ts and the docs page were at their limits: the command
  helpers moved to `mode-process.ts`, the type to `version-run.ts`, the run
  routes to `run-routes.ts`, the Start over text to a new docs page.

## Plan and checks

1. Icon row (`prototype-actions.tsx`), card corner and Bigger header; Open
   out of `TipButtons`. Done; looked at in the browser through a throwaway
   harness page rendering the real `LiveScreen` (removed): hover tooltip,
   the panel header row, no Start over without a reset, the panel closing on
   Start over. A real running prototype was not tried (none can run in this
   copy).
2. Server: `PrototypeMode.startOver`, `POST /api/kobble/explorations/start-over`,
   `canStartOver` on the page. Tested in `prototype-start-over.test.ts`
   (reset in place of start, stop first, refused without reset, route).
3. `prototype.reset` in the company schema; upkeep asks for it
   (`prototype-upkeep.ts`, test updated); Kobble's own factory names it.
4. Migration `upgrade/prototype-reset.ts`, tested.
5. Docs: `prototype-start-over.md` (new), `prototypes.md`, `prototype-bigger.md`.

![The icons on the card, Start over's tooltip](factory/runs/issue-486-icons-card.png)
![The Bigger panel's header](factory/runs/issue-486-icons-bigger.png)

## Refactor review

Reviewed the whole diff against the plan and its callers: the icon row
(one component, used in the card and the panel, nothing duplicated), the
Start over path (page → `start-over` route → `ExplorationPrototypes` →
`PrototypeMode.startOver`, which shares `bringUp`, `halt` and
`showStarting` with start and stop), the upkeep and migration. One change:
`startOf` and the new reset lookup each had their own try/catch around the
company file; both now read it through `setupOf()` in `mode.ts` (no
behaviour change). Left as it is: the thin `ExplorationPrototypes.startOver`
(same shape as its neighbours) and `run-routes.ts` (two routes that share
the keeper). Checks: type check, lint on the touched folders, 78 prototype
and exploration tests.

## Later

- The pre-existing lint errors in `board-work.ts` (305 lines) and
  `connect-work.ts` (`workFor`, 61 lines) are not from this card.

## Result (feature check)

Built: on a running prototype, Bigger, Open in a new tab and Start over are
icon buttons in one row in the picture's corner (the same row, without
Bigger, in the Bigger panel's header); the box's bottom row keeps Pick this
way and Show on your phone. Start over runs the company's `prototype.reset`
in place of `start`, and is not shown without one.

How to try it: open an exploration with a running prototype, hover its
picture, click the round-arrow icon; the card shows its starting state, then
the frame comes back on the start page. In a company with no
`prototype.reset`, only Bigger and Open show.

### Journeys

1. **A person wants to start over a prototype.** Steps: Explorations → the
   basket exploration → Start on prototype B. Happened: the card went to
   its starting state ("Starting the prototype"), requests all 200. This copy
   has no prototype setup for Acme and Doodle's work-out of one needs an AI
   service, so it stayed starting: **no live prototype could be reached, so
   Start over was not clicked through against a running server.**
   ![starting state](factory/runs/issue-486-check-starting.png)
2. **A person wants the icons on a prototype's picture.** Steps: a throwaway
   page (removed) rendering the real `LiveScreen` with and without a reset
   handler, hover the picture's corner. Happened: three round icons
   (Bigger, Open, Start over) with the tooltip "Start over"; without a
   handler only two. Open links have `target=_blank`, `rel=noreferrer` and
   their words as aria-label.
   ![the corner row](factory/runs/issue-486-check-corner.png)
3. **A person wants Bigger and then Start over from the panel.** Steps:
   click Bigger, look at the header, click Start over there. Happened: the
   header has sizes, Open, Start over and Close; Start over ran once and
   closed the panel. No console errors besides a missing favicon.
   ![the panel](factory/runs/issue-486-check-panel.png)
4. **The server side.** The tests for Start over (stop first, reset in place
   of start, refused without reset, already-starting left alone, the route
   and `canStartOver`), the upkeep card and the migration: 13 pass.

Console on the Explorations pages: two hydration errors (a button inside a
button in Sprocket's "Ask anything" dock), not from this card.

### Not checked

- Start over against a really running prototype, and the frame reloading on
  the start page (needs a prototype that can start in this copy; the server
  behaviour is covered by the tests above).
- A phone's width on a real board (the throwaway page was fixed-width).
- The it and de words were read in the catalogue, not on screen.

### Fixed while checking

Nothing.

### Later

- Sprocket's dock nests a button in a button (hydration error on every page).

## Knowledge base

New lessons page `docs/reference/lessons/size-limits.md` (lint's 300 lines of
code come before the size check's 400; a page over its limit may not grow),
listed in the lessons index; one line added to `trying-kobble-in-a-copy.md`
(a harness server and its process id). The feature pages were written with
the build (`prototype-start-over.md`, `prototype-bigger.md`, `prototypes.md`).
For the core: the two lessons hold for any company using the core's checks,
and are written without a company's names.
