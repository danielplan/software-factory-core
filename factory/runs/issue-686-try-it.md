# Card #686: A card in Review can be tried with one press

Card: https://github.com/danielplan/software-factory-core/issues/686

## Plan (from the card)

1. Find why the real AI was missing in #671's check and fix it, with a test on Kobble's own factory and a card that touches Doodle.
2. "Needs live AI" does not reach the owner when the copy has the real AI: the answer becomes Check it again with what to try (also when the check wrote Try this first, and for the builder's doubts).
3. Try it on every card in Review whose product can run, the main button of Try this first: the card's own branch in a copy (demo data, stand-ins, real AI, the feature check's start), the situation the check describes made, the page opened in a new tab, the step it is on shown, a start that fails said in words, the card's number shown in the opened page.
4. What to try as steps on the card, each with Works and Doesn't work (a few words); all work: Ready to merge; one does not: Send back to To do with the step and the words.
5. It cleans up: the copy stops when the owner decides, or after an hour unused; Try it opens the same one again until then.

## Status

Built, checked near the change and tried for real (below); the factory's full verify is still to run.

## Done

1. **Why the real AI was missing**: `Started` listed only the products with a page (the screens), and the stand-ins and real-AI sections of the prompt only name products that were started. Kobble's server has no page: it comes up behind the dashboard, so `standIns` and `realAi` never reached the check. `openScreens` / `runningOf` (`builder/copy-servers.ts`) now return every product that runs (`Started.screen` says which ones people open). Test: `copy-products-kobble.test.ts` (Kobble's own factory, a card that touches Doodle: the section says "The real AI is there", Doodle, the stand-ins and Try it's words).
2. **Needs live AI**: `builder/live-ai.ts` (`checkWithRealAi`) used by `decideAnswer` at the hand-over (`hand-over.ts` gives it the copy's `realAi` products and whether the check was asked again already). A promise not proven whose reason says a live AI or an AI key is missing is Check it again with what to try (the promises' own "Try it" lines), whatever the check wrote; once, so a copy that truly cannot reach Claude is not checked forever; "Something is broken" stays. The builder's doubts reach the owner only as the check's Proof, so the same rule covers them. Test: `live-ai.test.ts`.
3. **Try it** (server, `extensions/factory/try-it/`): `copy.ts` (the card's branch as the code host has it, detached, in `<project>-prototypes/try-<card>`, packages cloned and made ready, the commit checked against the branch's, taken away with what its products made beside it), `run.ts` (`TryIts`: start, same copy again, touch, stop, an hour unused; `tryParts`: the feature check's parts plus `FACTORY_TRY_CARD`, `FACTORY_TRY_COMMIT` and a home folder of its own; `makeSituation`: the product's `tryIt.situation` command), `hand-off.ts` (the check's `### Try it`: Open and Set up), `steps.ts`, `routes.ts` (try-it, touch, stop, send-back; every deciding route also stops the copy), `trying.ts` (this Kobble is a copy). The start is the feature check's (`openScreens`, one start of the products).
   - Core: `tryIt: { about, situation }` in a product's `product.json` (optional). Kobble's server declares it: `scripts/kobble-try-situation.mjs` makes an exploration with the idea in quotes and prints `FACTORY_OPEN=/explore/<id>`.
   - The check's prompt names the products' `tryIt.about` (`tryItSection`); the skill has a `try-it.md` page, and `Should see:` joins `Look at:` and `Try it:` (read into `ProofPromise.see`, kept by `proofOfNote`).
4. **Page** (`extensions/factory/try-it.tsx`, `use-try-it.ts`, `review-answer.tsx`, `app/trying-notice.tsx`): Try it is the main button of Try this first (quiet beside the other answers, the section's own button for a card with no answer); the tab is opened at the press and sent to the page when the copy answers; the step it is on, where it runs, Open again, Stop; why it could not start; steps with Works and Doesn't work; all Works posts "I tried it"; Doesn't work asks for words and Send back. The opened copy shows "Trying card #N · version …" at the top. Words in `locales/<language>/tryIt.json`, English, Italian and German.
5. **Cleanup**: Stop, any deciding route, Kobble stopping, and an hour unused (`TryIts`, `unref`ed timer) stop the products and take the copy away.
6. Docs: `docs/reference/features/try-it.md`, `review-answer.md`, `feature-check-copy.md`, the server's `BLUEPRINT.md`, a lesson (`trying-a-card-for-real.md`); the skills' installed copies refreshed.

![The page Try it opened, in the card's version](factory/runs/issue-686-try-opened-page.png)

![A card in Review: Try it, and the steps with Works and Doesn't work](factory/runs/issue-686-card-try-first.png)

![A copy that could not start: why, and the steps still readable](factory/runs/issue-686-card-could-not-start.png)

![A step that does not work asks for a few words and Send back](factory/runs/issue-686-card-send-back.png)

## Plan and checks

1. Kobble's own factory, a card that touches Doodle: the prompt says the real AI is there (test).
2. "Needs live AI" with a `realAi` product: Check it again, also from Try this first; not without `realAi`, not twice, not for another reason (test).
3. The copy: the card's branch, a change on the branch seen after the next press, the owner's folder and branch untouched, removed with what it made (test with a real git project).
4. The start: Try it's parts have the stand-ins and the card's number; the situation command is told the check's words and may name the page; a failing one does not stop the copy (tests).
5. The lifecycle with the copy pretended: starting, running, the same one again, failed (said in words, starts again), an hour unused, stopped while starting (tests).
6. Routes: only a card in Review; a step that does not work goes back with the step and the words and stops the copy; deciding routes stop it (tests).
7. For real, on this copy (a throwaway script, `factory/scratch/try-real.ts`): the branch `factory/issue-9686` of this repository, with a run file with `### Try it`. Pressed: the copy ran in 13 to 16 seconds (copy, packages, products, situation), the page answered at its own port, an exploration X-7 with the idea was made and opened, the page's top showed "Trying card #9686 · version …". A change on the branch (the note moved to the top) showed after stopping and starting again, with the new commit. Stopped: the port closed, the copy and its demo folders were gone, the branch taken away.

## Reach

- Every card in Review shows Try it where the project has a product with a page; a project without one shows no button and no section (no steps either).
- The Review chip on the board and the answer's words are unchanged (`answer-look.ts` changes only which button is main); the Board gallery is not touched (no board card changed).
- `ProofPromise` and `NotSeenItem` gain an optional `see`; an old kept proof has none. `proofOfNote` rebuilds a promise from known fields, so `see` is read there too.
- `Started` has a new `screen` field; the feature check's browser is started when a screen runs, as before. The prompt now also names backends that came up behind a page (stand-ins, real AI).
- Every project gets the skills' new page and the `Should see:` line with its next upgrade; no migration (`tryIt` is optional, nothing a company must do by hand).
- A product that wants its page to show whose version runs reads `FACTORY_TRY_CARD` and `FACTORY_TRY_COMMIT` (Kobble does).

## Not proven here

- Pressing Try it in the page against a card with a real pull request, and the tab opening: the browser opens the tab at the press and the demo board's cards have no branch (the page showed the failure and the steps). The server's start, the situation and the page of the copy were seen through a script that calls `TryIts` as the route does.
- Send back with a real pull request (the demo's cards have none: the page showed the refusal "has no open pull request"); the route is covered by a test with a pretend board.
- The hour: tested with a short time, not waited.
- A product other than Kobble's with its own `tryIt`: none exists in the example company.

## Noticed

- `packages/core/test/no-company.test.ts` finds words in files this card did not touch (`factory/runs/issue-580-…`, `-606-`, `-661-`, `docs/reference/lessons/checking-the-core.md`), as the run of #678 noted.
- `packages/kits/test/kits.test.ts` "the example company's factory, with the core's kits" expects the example's orders service to start with `npm run start:dev`, while `examples/acme/orders/product.json` says `node pretend-orders.mjs`.
- `npm run check:borders:server` reports six `server-core-not-to-extensions` imports that main has too (`api.ts` → `factory/builder/protocol.ts`, `environment/*`).

## Refactor

Reviewed the diff against the card. Changes made: `openScreens` is the one start (`withScreens` uses it), the three prompt sections share `startedOnly`, `decideAnswer` hands the live-AI rule to `checkWithRealAi`, the proof types moved to `proof-types.ts` (protocol.ts was at its size limit), and the card route for the type is its own function. Nothing else worth changing.

## Result
