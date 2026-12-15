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
