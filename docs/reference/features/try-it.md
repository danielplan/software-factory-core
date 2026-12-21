# Try it: a card in Review, tried with one press

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Review answer](review-answer.md)

**Type:** Reference · Answers: how does the owner try a card's version before merging, what does the factory make for them, and when does it stop?

The factory tries everything it can itself (the check, with the real AI and the
stand-ins of its copy). It asks the owner only for what needs them: their
taste, their phone, their account. When it does, the card in Review has
**Try it**: one press, and the card's own version is open in a new tab at the
right place, with what to look at beside it.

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
2. **Its products, started the way the feature check starts them** (`openScreens`
   in `builder/copy-servers.ts`, the one start; there is no second way): on the
   copy's own ports, with the demo data, the stand-ins on and the real AI there.
   Every product is told whose version runs (`FACTORY_TRY_CARD`,
   `FACTORY_TRY_COMMIT`) and gets a home folder of its own
   (`SOFTWARE_FACTORY_HOME=<copy>-home`), so the owner's list of projects, app
   and data are never read or written. The copy's settings files (`.env` …) are made from
   the project's examples, never the owner's (`settingsFromExamples`).
3. **The situation the check describes**: under `### Try it` in its Result the
   check writes `**Open:**` (a page's path) and `**Set up:**` (what to make
   there; [the check's page](../../../packages/skills/skills/check-feature/try-it.md)).
   A product says how it makes it as `tryIt` in its `product.json`: `about` (the
   words `Set up` may use, given to the check) and `situation` (a command, run in
   the product's folder in the copy, told the line in `FACTORY_TRY_SETUP`, the
   card in `FACTORY_TRY_CARD` and each running product's address in
   `FACTORY_URL_<ID>`; it may print `FACTORY_OPEN=<path>`, the page to open).
   Kobble's own: an exploration with the idea, ready for Doodle
   (`scripts/kobble-try-situation.mjs`). A situation that cannot be made does not
   stop the copy: the page opens at its start and the card says so.
4. **The tab goes to the page** once the copy answers. The copy's
   Kobble shows the card's number and version on every page
   (`GET /api/kobble/factory/trying`, `app/trying-notice.tsx`).

A copy that cannot start (the branch is not pushed, the disk is full, a product
does not answer) says why in plain words, in the tab and on the card; the steps
stay readable. Pressed again, Try it opens the same copy; a copy that failed
starts again.

## The tab is never empty

A copy can take minutes, so the tab opens at once on a page of Kobble's own,
`/factory/try/<card>` (`try-page.tsx`, without the sidebar): the card, "Starting
it" with the step it is on, why it could not start, and, once it runs, on to the
copy's address. The tab presses Try it itself and follows the copy on its own
(`try-tab.ts`), so it does not depend on the card staying open; the card hears of
each change from the server (the label `try-it`). Where the browser blocks the
tab, the card starts the copy and offers **Open it again**.

## What to try, as steps

The steps on the card are what the check could not see: each Proof promise **Not
proven**, with its `Look at:` (what it is), `Try it:` (what to do) and `Should
see:` (what the owner should see). Each has **Works** and **Doesn't work**
(`try-it.tsx`).

- **All work**: the card becomes Ready to merge, as "I tried it, it works" does
  ([review answer](review-answer.md)).
- **One does not**: Doesn't work asks for a few words, and **Send back** puts the
  card in To do with the step and the words (`POST …/try-it/send-back`,
  `stepFailed` in `try-it/steps.ts`).

## It cleans up

The copy stops, with its folder and what its products made beside it
(`removeTryCopy`), when the owner decides (merge, "I tried it", check again, send
back, a change, delete: `stoppingWhenDecided`), when they press Stop, when
Kobble stops, and after an hour unused (`TryIts`; pressing Try it again, a step
marked and `…/try-it/touch` start the hour again). Nothing merges by itself
after trying, and nothing is tried on the live app.

## For a company

Nothing to do: `tryIt` is optional, and a product without it opens at its page's
start. A company whose product needs a situation for a card (a made-up order, a
signed-in user) writes the command and the words in its `product.json`.
