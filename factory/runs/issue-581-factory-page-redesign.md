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

## Result (feature check)

Checked once in the running copy (page at 127.0.0.1:20098, demo server), by a checker that did not build it, against the card's text and drawings (the prototype only has the quiet card, and the card's words decide the rest).

**What was built:** the redesigned Factory page: quiet board cards with one chip for special cases, column heads without subtitles, settings where needed, the builder as one pill, a card panel with Live / Card / Activity tabs, equal-height stuck cards and suggested answers that send on a click.

**How to try it:** open Factory from the sidebar. Switch Bolt on in the pill (quick clicks), open a building card (Live tab opens first), a Review card (Card / Activity), the gear at the head of Review, and "How it builds" at the head of Building.

### Journeys

1. **A person wants to see the board and read it at a glance.** Steps: sidebar, Factory. Happened: plain cards show number, type icon and title only; Building cards show a blue "Building · N min" chip, a strip and "Now: …"; column heads show icon, name, count; "How it builds" at the head of Building, gear at the head of Review, Read it again beside the pill. No failed requests. ![the board](factory/runs/issue-581-check-board.png)
2. **A person wants to switch the builder on and off, quickly.** Steps: click the switch 3 times in a row, wait 6 s. Happened: it followed every click at once, stayed on the asked position (on) and the board confirmed it; the pill read "Bolt · Building 1 card" and card #48 moved to Building. Off state: "zz", "Bolt is not working · Cards in To do wait", no banner. ![builder on](factory/runs/issue-581-check-builder-on.png)
3. **A person wants to follow what the builder does on a card.** Steps: click the building card #48. Happened: the panel opens on Live (pulsing dot), stage line, Bolt's face with "Bolt is working on it", the dark trace with no box around it, then Pause left and "See where it is on the line" right; Activity shows the history and "See what it's doing". A card with no agent (#46 with the builder off) has only Card and Activity. ![Live tab](factory/runs/issue-581-check-live.png) ![Activity](factory/runs/issue-581-check-activity.png)
4. **A person wants to review a card and change the Review settings.** Steps: gear at the head of Review, open #44. Happened: the menu shows "Waits for you to merge" and Merge all; the panel has Card and Activity. The demo's Review cards have no pull request, so the pull-request link, "Merged", the clash border and the foot box for a change were looked at with a made-up board (a browser-side mock of the read, nothing in the repository): the clash card showed the red border and "Clash" chip, a very long title wrapped, a card with no type showed no icon, a merged one said "Merged". ![review settings](factory/runs/issue-581-check-review-settings.png) ![hard cases](factory/runs/issue-581-check-mock-tall.png)
5. **A person wants to answer a stuck or waiting card with a suggested answer.** Steps (answer request slowed by the mock): click a suggested answer on a stuck card; the same in the box above the board, then click the other answer while it sends. Happened: one request only, the picked option showed a spinner, the others dimmed and locked. Real stuck cards (the demo builder got stuck on #48 and #49 once it was switched on) have equal height with the action row pinned to the foot: Send and let it try again on the left, small icon buttons on the right. ![stuck](factory/runs/issue-581-check-pick-sending.png) ![box](factory/runs/issue-581-check-box-sending.png)
6. **A person wants to use it on a phone, and open a card by a link.** Phone width (390): pill, stuck cards and board fit. ![phone](factory/runs/issue-581-check-phone.png)

Console: two errors on every page, both from the Sprocket dock at the foot ("a button cannot be a descendant of a button"), in code this branch did not change.

### Fixed while checking

- The Paused chip showed the whole pause sentence ("Paused: Claude's usage limit · carries on by itself at …"), cut off at the card's edge; the card asks for one or two words. The chip now says "Paused" (the hover keeps the sentence). `card-chip.ts`, with a test. ![paused chips](factory/runs/issue-581-check-paused-chip.png)

### Not checked

- The Review card's "ask for a change" box fixed at the foot of Activity, and the pull request link in the panel: no demo card in Review has a pull request. The code was read, not clicked.
- The panel's "needs you" answers (the third place picks send): the same component as the box above the board, which was clicked.
- Motion (hover lift, bob, pop-in, turning gear) was not judged in still pictures.

### Later

- `/build?card=44` (the link Home's "Open" uses) does not open the panel; the same on main.
- A card's "Now: Step: Take the card" reads the server's step line, which can lag behind the trace (the trace was already at step 10). Server side, outside this card.
- The box above the board sends "**b**: Green" while a stuck card sends the answer text only; the same on main.

## Learnings

Written to `docs/reference/lessons/building-the-page.md` (a switch on the board's
reading, lint's shape of a hook, splitting a panel, mocking the board for hard
states, the Board gallery is the explorations board, a full index, prettier on a
whole package, the shell can look at the page) and its index entry.

Later: suggestion for the factory core, without a company's words: a demo
environment's controls (the builder switch) act for real, so a check that drives
them through the browser must mock or undo them; a stand-in board could also hold
a card in each special state so the hard states need no mock.
