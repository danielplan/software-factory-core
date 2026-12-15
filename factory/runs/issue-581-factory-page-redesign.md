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

(nothing yet)

## Handoff

(nothing yet)
