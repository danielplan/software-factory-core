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

## Refactor review

Reviewed the diff (`builder/hold.ts`, `board-work.ts`, `factory-view.ts`,
`hold-words.ts`, `hold-line.tsx`, `board-card.tsx`) against its callers. The
hold's state is owned in one small class (`Hold`) and the page's words are
kept apart from the component, so nothing needed splitting. One small change:
`hold.ts` takes its view type from `api.ts` instead of repeating it. The
`\u0001` slot in `hold-words.ts` is a small local trick to put links inside a
translated sentence; the dashboard has no `<Trans>` use yet, so it stays local.

Later: the `{ waitsFor, next }` shape is written out in four places (api.ts,
factory-view.ts and the two zod schemas); the dashboard schemas must repeat it.

## Result (feature check)

**Built:** while the factory holds new cards for the new Kobble, the Build
page shows one quiet line at its top ("Waiting for #1 and #2 to finish, then
starting on the new Kobble. #48 and #49 start after that.") with the card
numbers as links, and each To do card the hold keeps waiting carries a
"Waits for the new Kobble" sign. Both go when the hold is gone.

**How to try it:** a real hold needs a card under way and an update to the
factory's own source, which the demo project cannot make. Open the Factory
page of the demo copy and answer `/api/kobble/factory` with `hold` set and
`waitsForKobble: true` on the To do cards (what the server test checks); or
run the factory on Kobble's own source and pull a main that changes it.

### Journeys

1. **A person wants to see why To do is not moving.** Steps: Home, then
   Factory, with the factory answer carrying a hold (`waitsFor` #1, #2;
   `next` #48, #49; the real demo board, answer patched in the browser).
   Happened: the line shows at the top with the four numbers as links, and
   #48 and #49 carry "Waits for the new Kobble"; other columns unchanged.
   No new console errors (the two nested-button errors come from the
   Sprocket dock, not this card).
   ![the line and the signs](factory/runs/issue-539-check-hold.png)
2. **A person wants to open a card the factory waits for.** Steps: click
   "#2" in the line. Happened: the card's panel opened with its pause and
   history.
   ![the card panel](factory/runs/issue-539-check-link.png)
3. **A person wants the line gone when the hold is over.** Steps: reload the
   page with the unpatched answer (no hold). Happened: no line, no signs.
   With a hold and no card running, the line says "Waiting for the kobolds
   to finish, then starting on the new Kobble."
4. **A person on a phone, with many cards.** Steps: 390px wide, 6 cards
   waited for and 8 after. Happened: the line wraps, stays readable, nothing
   overlaps.
   ![narrow width](factory/runs/issue-539-check-narrow.png)

Also run: `builder-lanes.test.ts` and `hold-words.test.ts`, all 10 pass.

**Not checked:** a real hold made by a real update (see above; the server
test covers it); the line in Italian and German on screen (the words and
list joining are covered by `hold-words.test.ts`).

**Later:** the hold shape is written out in four places (noted by the
refactor). The `npm run lint` failure on `packages/core/src/index.ts` is from
main.
