# Card #581: Factory page redesign

Card: https://github.com/danielplan/software-factory-core/issues/581
Prototype: exploration X-32, variant A (branch `proto/X-32-a`, "Quiet cards": only `board-card.tsx` and `status-sign.tsx`). The rest of the card (panel tabs, builder pill, settings, stuck cards, suggested answers) has no prototype code: built from the card's text.

## Plan and checks (from the card, made concrete)

All in `packages/dashboard/src/extensions/factory/` (and the shared card-type
component). No server change, no new library (radix-ui Popover/Tabs, lucide,
Tooltip, AgentTrace, KoboldHead). Order, each slice keeps the page working:

1. **Quiet board cards**: number + small type icon (name in a tooltip) + sign
   top right (Building hammer "Building · N min" blue with a thin strip and a
   "Now: …" line; Waiting; Hint sent; Clash with a red border); regular
   weight title; no Origin, no Built by, no red Fix label (the flag stays in
   the data); PR link, "Merged" on a merged one. Hover lift, press down, sign
   pop-in, hammer bob (motion-safe only).
2. **Column heads**: icon, name, count (no subtitle). Review: a settings
   dropdown (Auto-merge, Merge all). Building: "How it builds" as a small
   labelled button. Page head: Read it again as an icon button.
3. **Builder pill**: Bolt's face, name + what he does, the switch; off: asleep
   face + "zz", "Bolt is not working · Cards in To do wait". The switch holds
   the asked position until the board confirms or 4 s.
4. **Card panel**: head (#number, type chip, status chip, more menu with
   Delete card two clicks, close), title, Tabs Live / Card / Activity.
5. **Stuck cards**: equal height, action row pinned at the foot.
6. **Suggested answers send at once** (stuck card, box above the board, the
   panel's "needs you").
7. i18n (en, it, de), docs, the Board gallery (X-6) hard cases.

Checks, cheapest level: unit tests for pure helpers (minutes since, the
held switch, the card sign chip kinds, answer send); screenshots by eye of
each state in the browser; `npm run verify` once at the end.

## Reach

- `Card` (board-card.tsx) is used by the board columns only; `PlannedCards`
  has its own look and stays.
- `StatusSign`/`sign-look.ts` words are also used by the panel's status line
  (`statusOf`) and the server's support buttons? (server only names labels).
- `AskForm` is shared by the box above the board and the panel's Needs you.
- `QuickPicks` lives in stuck-cards.tsx only.
- `TypeChip` is used in the panel head and elsewhere (explorations?): the
  board card uses a new small icon instead.
- Factory i18n keys `factory.means.*`, `factory.card.fix`, `factory.card.from*`
  lose their users: remove them in all three languages.

## Done

All seven slices, in `packages/dashboard/src/extensions/factory/`:

1. Quiet board cards: `board-card.tsx`, `status-sign.tsx` (the chip), `card-chip.ts`
   (what chip a card gets, minutes of a build).
2. Column heads (icon, name, count), `review-settings.tsx` (Auto-merge, Merge all),
   `HowItBuildsButton` in `flow-dialog.tsx`, Read it again as an icon.
3. `builder-pill.tsx` (Bolt, `bolt.tsx`), `held-switch.ts`; the switch reads the live
   state (`useFactoryState`), because the board's view only changes at the next read.
4. Panel: `card-panel.tsx`, `panel-tabs.tsx`, `panel-tab.ts`, `panel-live.tsx`,
   `panel-card.tsx`, `card-menu.tsx` (old `delete-card.tsx`, `run-link.tsx` removed).
5. Stuck cards: `stuck-cards.tsx`, `stuck-close.tsx` (`StuckFoot`), `stuck-picks.tsx`.
6. Suggested answers send at once: `stuck-picks.tsx`, `waiting-card.tsx` (`Answers`).
7. Words in en/it/de (`factory.chip.*`, `factory.panel.tabs.*` and others; the unused
   `means`, `card.fix`, `card.fromShort`, `card.building` are gone). Docs: new page
   `docs/reference/features/factory-cards.md`, and the status sign, merging, kobolds,
   stuck-and-paused and factory pages follow.

Tests: `card-chip.test.ts`, `held-switch.test.ts`, `panel-tab.test.ts`; the whole
dashboard unit suite (309 tests), lint, type check, dependency check and knip pass.

## Decisions and differences

- **Board gallery (X-6)**: it holds the cards of the _explorations_ board (choices,
  sketches, plans), not the Factory board's cards, so a change to the Factory board's
  cards cannot be checked on it. The Factory page's hard states were looked at in the
  browser with a made-up board (a mocked read of the board in the page, nothing
  shipped): very long title, no type, building with no steps yet, paused, asking
  (Hint sent), waiting for the new Kobble, a clashing pull request, builder off, stuck
  cards of different lengths. Screenshots: `issue-581-*.png` in this folder.
- The stage line in the Live tab shows the sign (chip), a dot for each session when the
  sign has them, and the sign's one-sentence meaning (the drawing's separate
  sub-titles per state come from that sentence).
- "Now: …" on a card is the builder's latest step (`builder.now`); a card whose build
  sign says Building but that this computer does not build still gets the strip.
- The `Origin` and `Built by` lines moved to the panel's Card tab (the `from` data came
  with the board card, no server change).
- The prototype branch `proto/X-32-a` only had the quiet card; its title weight, the
  chip colours and the type icon were taken from it; the card text decided the rest.

## Handoff

Nothing left in the plan. Not done: the made-up trace steps of the prototype's
`?state=live` were never brought in (prototype-only).

## Refactor review

Reviewed the diff against the card and its callers (board card, columns, panel,
stuck cards, waiting box). No new library; Popover, Tabs and Tooltip are radix-ui.
Pure rules sit in `.ts` files with tests (`card-chip.ts`, `held-switch.ts`,
`panel-tab.ts`); no file is over the limits; no dependency cycle (one found while
building and fixed: `Known` now lives in `panel-tabs.tsx`). Small changes made: the
building strip follows the chip's kind (one rule, not two), and the file headers
that still described the old places (Review's switch and Merge all, picks that
fill a box) now say where they are and that a pick sends. Checks: lint, type
check, knip, 309 dashboard unit tests pass.

Later (not done): `Answers` (waiting-card.tsx) and `QuickPicks` (stuck-picks.tsx)
are two looks of one "pick sends at once" rule; if a third place needs it, share
the sending state.
