# A started card says on which computer it is, and only what builds here moves

Card: [#894](https://github.com/danielplan/software-factory-core/issues/894). The agreed plan is on the card; its last sketch comment is the drawing built.

## Built

- The line "On …" / "Started on …" (`card-where.ts`, `card-building.tsx`), with the words in `factory-where.json`.
- Blue edge, Bolt and his bubble only when this computer's job is on a card that builds (`buildsHere`); the animations are in `motion.css`.
- The strip and the chip's bob are gone; another computer's chip is grey.
- The server: `startedOn` for To do (`build-sign.ts`), and `builder.now` empty before the first step.

## Reach

- The card's side panel shows the same chip (`card-panel.tsx`): now still, and grey for another computer.
- `KoboldHead` gained `eyesClassName`; its other users are unchanged.
- `builder.now`: the Factory page only.
- The Board gallery (X-6) holds exploration board cards, not Factory cards: not touched.

## Checks

- `card-where.test.ts`: comments through the server's view to the line, and which card moves.
- In the browser with a made-up board (the answers of `/api/kobble/factory` rewritten in the page): computer and phone width, the three languages, long name and long step, "Getting started", reduced motion.
- Not seen: a real job of this computer's builder on a card, and two real computers.

## Refactor

Reviewed the diff and its callers; four small changes, no new behaviour: the "which computer" reading is in one place (`claimedBy` in `build-sign.ts`), Bolt on the card is `BoltFace` from `bolt.tsx`, the card's line says plainly whether it is in Building or To do, and two misplaced or outdated names and comments are fixed.
Lint, type check, format, size and the nearby tests (489) pass. Not looked at again in a browser: this step had no running products.

## Feature check, 2026-12-24 (not finished: disk full)

The shell could not run (ENOSPC on `/tmp/claude-1000`), so nothing here is committed and no test ran.

Change list:

1. A card in Building that was never started says "On this computer" (the demo's #46 and #47, so also a card a person moved there by hand, on every computer). The plan: a card never started has no line.
2. A card built on fedora whose last note is a question says "On this computer" (seen with the real server). `claimingStart` finds no start after that note, and no start counts as here. Giving up should do the same (read in the code).
   One fix for both, not tried: `builderMarks` in `factory-view.ts` also serves `startedOn` in Building; `whereLine` words the line from `card.startedOn` (or this computer's job), with "On" in Building. Add both cases to `card-where.test.ts`.

Seen working: "On fedora", long name cut, grey chip, "On another computer", "Started on this computer" after a real build and Retry, a real builder job moving only its own card, long step cut with the whole text on hover, "Getting started", en/it/de, reduced motion, phone width in English.

## After the check

Both changes are made: the server sends `startedOn` in Building too, and the card's line is worded from it (or from this computer's job), never from the sign's `here`. Both cases are in `card-where.test.ts`.

Still so, and older than this card: the chip's hover on a card another computer asks about, or gave up on, says "this computer".

## Later

- At phone width the builder switch at the top of the Factory page widens the page in German and Italian (466 and 423 px of 390), also without this change.
- `packages/server/.env` and `packages/dashboard/.env` have no example file.
