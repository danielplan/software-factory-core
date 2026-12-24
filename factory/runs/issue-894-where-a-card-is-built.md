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

## Later

- At phone width the builder switch at the top of the Factory page widens the page in German and Italian (466 and 423 px of 390), also without this change.
- `packages/server/.env` and `packages/dashboard/.env` have no example file.
