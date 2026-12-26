# Try it: a card in Review, tried with one press

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [A card's page](card-page.md)

**Type:** Reference · Answers: how does the owner try a card's version before merging, what does the factory make for them, and when does it stop?

A card in Review has **Try it**, for what only the owner can see: their taste,
their phone, their account. One press, and the card's own version is open in a
new tab at the right place. (The build line's step of the same name is
[Try it, the step](feature-check.md).)

## What one press does

`POST /api/kobble/factory/try-it` (`try-it/routes.ts`, `TryIts` in
`try-it/run.ts`) starts, for a card in Review, in this order (the page shows the
step it is on while it starts, `GET /api/kobble/factory/try-it`):

1. **The card's version, in a copy of its own** (`try-it/copy.ts`): the branch
   as the pull request has it (the code host's, else this computer's), checked
   out detached in `<project>-prototypes/try-<card>`, never in the owner's
   folder and never on a branch a builder's copy holds. The project's installed
   packages are cloned into it and made ready as for any copy. The commit that
   runs is checked against the branch's.
2. **Its products, started the way the Try it step starts them** (`openScreens`
   in `builder/copy-servers.ts`, the one start; there is no second way): on the
   copy's own ports, with the demo data, the stand-ins on, [closed](closed-copies.md) to the outside; the AI is real when the step's `set_up` says so.
   Every product is told whose version runs (`FACTORY_TRY_CARD`,
   `FACTORY_TRY_COMMIT`) and gets a home folder of its own
   (`SOFTWARE_FACTORY_HOME=<copy>-home`), so the owner's list of projects, app
   and data are never read or written. The copy's settings files (`.env` …) are made from
   the project's examples, never the owner's (`settingsFromExamples`).
3. **The situation Try it describes**: when a product declares `tryIt`, the
   step's `done` may also give `open` (a page's path) and `set_up` (what to
   make there), kept hidden in the card's page.
   A product says how it makes it as `tryIt` in its `product.json`: `about` (the
   words `set_up` may use, given to the Try it step) and `situation` (a command, run in
   the product's folder in the copy, told that text in `FACTORY_TRY_SETUP`, the
   card in `FACTORY_TRY_CARD` and each running product's address in
   `FACTORY_URL_<ID>`; it may print `FACTORY_OPEN=<path>`, the page to open).
   Kobble's own: an exploration with the idea, ready for Doodle
   (`scripts/kobble-try-situation.mjs`). A situation that cannot be made does not
   stop the copy: the page opens at its start and the card says so.
4. **The tab goes to the page** once the copy answers. The copy's
   Kobble shows the card's number and version on every page
   (`GET /api/kobble/factory/trying`, `app/trying-notice.tsx`).

A copy that cannot start (the branch is not pushed, the disk is full, a product
does not answer) says why in plain words, in the tab and on the card. Pressed again, Try it opens the same copy; a copy that failed
starts again.

## The tab is never empty

A copy can take minutes, so the tab opens at once on a page of Kobble's own,
`/factory/try/<card>` (`try-page.tsx`, without the sidebar): the card, "Starting
it" with the step it is on, why it could not start, and, once it runs, on to the
copy's address. The tab presses Try it itself and follows the copy on its own
(`try-tab.ts`), so it does not depend on the card staying open; the card hears of
each change from the server (the label `try-it`). Where the browser blocks the
tab, the card starts the copy and offers **Open it again**.

## It cleans up

The copy stops, with its folder and what its products made beside it
(`removeTryCopy`), when the owner decides (merge, a change, delete:
`stoppingWhenDecided`), when they press Stop, when Kobble stops, and after an
hour unused (`TryIts`; pressing Try it again and `…/try-it/touch` start the
hour again). Nothing merges by itself after trying, and nothing is tried on the
live app.

## For a company

Nothing to do: `tryIt` is optional, and a product without it opens at its page's
start. A company whose product needs a situation for a card (a made-up order, a
signed-in user) writes the command and the words in its `product.json`.
