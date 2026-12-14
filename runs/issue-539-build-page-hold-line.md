# The Build page says when cards wait for the new Kobble (card #539)

## Request

[Card #539](https://github.com/danielplan/software-factory-core/issues/539).
While the factory holds new cards for the new Kobble
(`untilDone` in `updates/served.ts`), the Build page was silent: no problem,
no sign on the waiting cards, no hold in the builder's view.

## Plan and what was built

- **Server**: `builder/hold.ts` (`Hold`) keeps the reason and the cards the
  rules would start but the hold keeps waiting (noted on each board reading).
  `BuilderView.hold` = `{ waitsFor: running card numbers, next: waiting card
  numbers }`; `CardView.waitsForHold`; `FactoryView.hold` and
  `FactoryCard.waitsForKobble` (To do only). `BoardWork.hold(...)` now reads
  the board at once, so the cards are known as soon as the hold is set.
- **Page**: `hold-line.tsx` / `hold-words.ts` (words through i18n in en, it,
  de; card numbers are links that open the card's panel), the sign on
  To do cards in `board-card.tsx`. `Column` moved to `board-column.tsx` to
  keep `factory-page.tsx` under the file-size limit.
- **Tests**: `server/test/builder-lanes.test.ts` (hold with a card running:
  state, signs, release), `dashboard/test/hold-words.test.ts`.
- **On screen**: ![the Build page with the line and the signs](factory/runs/issue-539-build-page-hold.png)
  made with the demo project and the factory answer patched in the browser
  (a real hold needs a card under way and an update; the data shape is the one
  the server test checks).

## Not done / noticed

- `npm run lint` fails on `packages/core/src/index.ts` (304 lines, limit
  300) from main, not from this card.
