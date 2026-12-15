# Quicker hand-off on Signals, more animation (card #554)

## Request

[Card #554](https://github.com/danielplan/software-factory-core/issues/554),
from exploration X-24, prototype A (`proto/X-24-a`). Each sorted Signals row
shows its quick actions without hover; a ready mark on the icon; **Hand off
all** for the ready ones; the same grey tile for "Someone" and the Backlog;
rows fade in and a row that goes slides out; the motion and quick actions
written down as shared design-system rules. The owner answered the open
question: **Hand off all sends only the signals with a clear plan.**

## Plan and what was built

Built from the prototype's diff against its base (`git diff main...proto/X-24-a`,
applied to today's main), then changed where the card says otherwise.

- **Ready** (`hand-off-ready.ts`): kind Hand off, a plan from Bolt, and Bolt
  not planning it now. One rule for the row's check and pill and for Hand off all.
- **Row** (`thing-row.tsx`, `thing-quick.tsx`): a dark **Hand off** pill (only
  when ready), a grey **Explore** pill, a small X for Dismiss; always shown,
  icons only on a phone. A green check (`ReadyMark`) on the source icon.
- **Hand off all** (`sieve-things.tsx`, `use-hand-off-all.ts`): a dark pill beside
  Sieve's line, "Hand off all N ready", shown with two or more ready among
  the things shown (the source chip's filter counts). It calls the existing
  group hand-off route once per ready thing.
- **Tile** (`page-bits.tsx`): "Someone" (a person glyph) and the Backlog (an
  inbox) share one grey tile (`GREY_TILE`); the unused `NoFace` is gone.
- **Motion** (`motion.css`, `use-thing-act.ts`): `thing-in` moved out of
  `index.css` (over its size limit, may not grow) into `motion.css`, with the
  new `thing-out`. A row slides out at the press (and every ready row with
  Hand off all) and comes back when the call fails. Pills shrink when
  pressed. Reduced motion: `index.css` already turns all animation off.
- **Docs**: `reference/design-system.md` (Motion: rows in and out, press
  feedback; quick actions and the ready check as rules) and
  `reference/features/sieve.md`.

## Decisions made on the way (cheap to change)

- **Hand off all runs one at a time**, not all at once as the prototype did:
  each hand-off makes a card and rewrites Sieve's file, so side by side they
  could clash. The first failure stops the rest and says why; the ones done
  stay done.
- **Explore opens an exploration on every row.** The prototype's Explore on a
  Hand off row only moved it to Explore first (it stayed in the list). The
  card says it "opens an exploration from it" and the row "slides out", so it
  calls the existing explore route, which works on any thing. The ⋯ menu in
  the opened row still moves a thing between the two ways.
- **Sliding out starts at the press**, not when the server answers: the list
  refresh can remove the row before the answer, which would cut the slide.
- The ready mark is a labelled image (`role="img"`, the words "Ready: has a
  clear plan"), so it is not colour only.
- No migration: nothing a company writes changes. No server change.

## Tests

- `dashboard/test/hand-off-ready.test.ts`: ready is Hand off with a plan and
  not being planned; `readyOf` keeps order; Hand off all goes one at a time
  and stops at the first failure.
- The existing i18n test checks the three languages carry the same words.

## Not checked

- **Not looked at in a browser.** In this session no background command can
  keep a server running while the browser looks at it, so there are no
  screenshots: the pills without hover, the check, the slide out, the grey
  tiles, Hand off all with two ready things. The page builds (`vite build`
  shows both keyframes in the CSS), type check, lint and dead code are clean.
  The feature check should look at all of it.

## Later

- Suggestion for the factory core, in general terms: for the React web-app
  kit, a list's rows that leave should slide out from the press and share
  one acting hook between the row and its opened part; a bulk action over
  items that each change shared state should run them in a loop, not
  side by side.
- Nothing in the page changes what the server's `handoff` route does when a
  thing's plan is missing; Hand off all never sends one.

## Refactor review

Reviewed the diff against the card and the callers (`ThingRow`, `ThingOpen`,
`Things`, `useThingAct`, `hand-off-ready.ts`). One change made: the opened
row (`ThingOpen`) made its own `useThingAct`, so Hand off pressed inside it
did not slide the row out and left the pills usable while it ran (a second
press could hand the same thing off again). The row now passes its one
`useThingAct` down (`acting`); `onSaid` is no longer a prop of `ThingOpen`.
No other finding: the helpers are small and each has one job, the shared
tile and motion rules already sit in one place, and no library covers any of
it. Checked: type check, lint, dead code, `hand-off-ready.test.ts`. Still not
looked at in a browser (no server can run in this session).

## Result (feature check)

Checked once in the running page and demo server, against prototype A's diff
(`proto/X-24-a`) and the card. The sorted list needs Sieve's AI step, which the
demo server has no stand-in for: "Go through them" never finished, so I wrote a
made-up `signals/.sorting.json` in the demo project (6 things, two with a plan)
and set demo signals back to "new" between rounds. Everything below ran against
that, through the page's own buttons and the real routes.

**What was built:** each sorted row shows its pills without hover (dark Hand off
only when ready, grey Explore, small X for Dismiss), a green check on the icon of
a ready row, "Hand off all N ready" beside Sieve's line (two or more ready),
"Someone" and Backlog on the same round grey tile, rows slide out, press feedback.

### Journeys

1. **A person wants to see what is quick to do on the sorted list.** Open
   Signals (unsorted: plain rows), press "Go through them", reload on the sorted
   list. Happened: pills visible with no hover on all six rows; Hand off only on
   the two with a plan; check only on those two icons; Someone/Backlog tiles
   match. Matches the prototype's layout and words.
   ![the sorted list](factory/runs/issue-554-sorted-list.png)
2. **A person wants to dismiss one.** Pressed X on one row. Happened: POST
   `group/dismiss` 200, the row went to Done as "Dismissed", counts dropped.
   ![dismissed](factory/runs/issue-554-dismissed.png)
3. **A person wants to explore one.** Pressed Explore on a Backlog row. Happened:
   the row got `animate-thing-out` at the press, an exploration (X-6) opened on
   Doodle's page; back on Signals the row sits in Done as "Exploration X-6".
   ![exploration opened](factory/runs/issue-554-explored.png)
4. **A person wants to hand off all that are ready.** Pressed "Hand off all 2
   ready". Happened: both ready rows slid out together, two POSTs `group/handoff`
   (one after the other) both 200, cards #50 and #54 under Done, the four
   non-ready rows stayed, the bulk button went away.
   ![after hand off all](factory/runs/issue-554-hand-off-all.png)
5. **A person wants to hand off one, from the pill and from the opened row.**
   Pill on the Pay button row: card #55, bulk button gone with one ready left.
   Opened the other ready row and pressed its Hand off inside: it slid out and
   became card #50 in Done, one POST.
   ![one hand-off](factory/runs/issue-554-hand-off-one.png)
   ![opened row](factory/runs/issue-554-opened-row.png)
   ![end state](factory/runs/issue-554-after-open-hand-off.png)
6. **A person wants to use it on a phone, with reduced motion.** At 390 px the
   pills are icons only (still labelled), the check shows, Hand off all sits beside
   Sieve's line; the list reads fine. With `prefers-reduced-motion` the rows'
   animation computes to `none`.
   ![phone](factory/runs/issue-554-phone.png)

Console: only the Sprocket dock's "button inside a button" hydration error, on every
page, from code this branch does not touch. No failed requests.

### Not checked

- The real Sieve sort (needs Claude); the failure path of Hand off all (a route that
  answers an error) and the row coming back after a failed press: only covered by
  the unit test, not clicked.
- Hover-only behaviour on touch hardware.

### Fixed while checking

Nothing needed changing.

### Later

- On a phone, Sieve's line gets narrow beside the Hand off all pill (it wraps to
  four lines). Fine, but the pill could drop under the line below `sm`.
- The factory has no stand-in for Sieve's sort, so a sorted list cannot be reached in
  a feature check without hand-writing `.sorting.json`; worth a stand-in in the
  server's `product.json`.
- Sprocket dock: a button inside a button (`SprocketAsk` around the face button).
