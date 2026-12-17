# Card #686: A card in Review can be tried with one press

Card: https://github.com/danielplan/software-factory-core/issues/686

## Plan (from the card)

1. Find why the real AI was missing in #671's check and fix it, with a test on Kobble's own factory and a card that touches Doodle.
2. "Needs live AI" does not reach the owner when the copy has the real AI: the answer becomes Check it again with what to try (also when the check wrote Try this first, and for the builder's doubts).
3. Try it on every card in Review whose product can run, the main button of Try this first: the card's own branch in a copy (demo data, stand-ins, real AI, the feature check's start), the situation the check describes made, the page opened in a new tab, the step it is on shown, a start that fails said in words, the card's number shown in the opened page.
4. What to try as steps on the card, each with Works and Doesn't work (a few words); all work: Ready to merge; one does not: Send back to To do with the step and the words.
5. It cleans up: the copy stops when the owner decides, or after an hour unused; Try it opens the same one again until then.

## Status

Built, checked near the change and tried for real (below). Type check, lint, dead code, copy-paste (0.93%), the docs-follow check and the 41 tests of this card pass; format is clean for every file this card changed. The factory's full verify is its own to run. The feature check was cut short (see Result): a second check on fresh products is what is left.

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

Reviewed again at the Refactor step (after the check was cut short): `try-it/run.ts` (one start, the feature check's, through `openScreens`; the lifecycle owns one entry per card, the hour, the copy's removal), `copy.ts`, `routes.ts`, the page's `try-it.tsx` / `use-try-it.ts`, and `live-ai.ts` against their callers. Each file keeps one responsibility, none is near the size limit, the hand-off and steps are shared by the server and the page through the proof's fields, and no second way to start a product exists. No change made; no new behaviour.

## Result

The check was **cut short by the checker**: it saved a one-line change to `try-it.tsx` while the copy's page ran, and the page's dev server went down with it (the browser's console shows the connection lost at that moment). The copy's products may not be started by the checker, so the rest of the journeys could not be clicked. Nothing here is a finding against the build; a second check on fresh products is what is missing.

### What was built

Try it on a card in Review (server `try-it/`, page `try-it.tsx`), the check's prompt told the real AI and stand-ins of a server behind the page, and "needs a live AI" turned into Check it again when the copy has the real AI (see "Done" above).

### How to try it

Open Factory, open a card in Review (#901 in the demo), press **Try it**. In the demo the cards have no branch, so it says why; a project of Kobble's own with a pushed branch opens the card's version in a new tab at the page the check named.

### Proof

Not proven: promises 2 to 10.

1. **Promise:** A card in Review whose product can run has **Try it**, and for Try this first it is the main button.
   - **Did:** Opened Factory, opened #901 (Try this first) in Review.
   - **Saw:** "Try it" is the dark main button, "I tried it, it works" sits beside it, quiet. The Try it section lists the steps, each with Works and Doesn't work.
     ![#901](factory/runs/issue-686-check-card-901.png)
   - **Verdict:** Proven: the screenshot shows both buttons and the steps.
2. **Promise:** A card that touches Doodle, checked in Kobble's own factory: the check is told the real AI is there, so "needs live AI" does not reach the owner.
   - **Did:** Ran `copy-products-kobble.test.ts` and `live-ai.test.ts` (all pass). Not seen in a running check: this check itself ran on the factory's installed version, whose prompt has no such section.
   - **Verdict:** Not proven: only a test shows it; a check run on a version with this change would show it.
   - **Look at:** The next feature check of a card that touches Doodle, in Kobble's own factory.
   - **Try it:** Start a card that touches Doodle and read the check's Proof when it is done.
   - **Should see:** What Doodle said, quoted in the Proof, and no "needs a live AI".
3. **Promise:** Press Try it: the card's version opens in a new tab at the described place, with the card's number shown.
   - **Did:** On the demo card, pressed Try it with a made-up branch for #901 (a stand-in on this copy's demo project, since its cards have no branch). The copy was made and its products tried, and could not start (below). Separately ran the server's `TryIts` for a throwaway branch of this repository, as the route does: it ran in 18 s at the branch's own commit (not this branch's HEAD), made the exploration X-7 and gave `/explore/X-7`, then stopped and left nothing behind. I did not see the opened page myself (the dev server went down, above).
   - **Mocked:** the branch of #901 (made on the demo project, deleted again).
   - **Verdict:** Not proven: the opened page and the card's number were not seen by me; the builder's `issue-686-try-opened-page.png` shows them.
   - **Look at:** The page a card's Try it opens.
   - **Try it:** In a project with a pushed branch for a card in Review, press Try it.
   - **Should see:** A new tab with the card's page and "Trying card #N · version …" at the top.
4. **Promise:** While it starts, the card says what it is doing.
   - **Did:** Pressed Try it twice; both times the copy answered before a screenshot could catch the step.
   - **Verdict:** Not proven: the step line was never on a screenshot.
   - **Look at:** The Try it section just after pressing the button.
   - **Try it:** Press Try it on a card in Review.
   - **Should see:** A spinner and "Making the card's copy", then the next step.
5. **Promise:** A copy that cannot start says why in plain words, and the steps stay readable.
   - **Did:** Pressed Try it on #901 with no branch: "It could not start: The card's version (the branch factory/issue-901) is not there to try: it was not pushed yet." Then with the made-up branch: the copy was made, the example company's products did not start.
   - **Saw:** The first message is plain and the steps stay below it. The second shows the raw marks of the feature check's text: `**Shop**`, backticks and `- ` lists run into one block.
     ![not pushed](factory/runs/issue-686-check-pressed.png)
     ![products did not start](factory/runs/issue-686-check-starting.png)
   - **Verdict:** Not proven: the second message is not plain words. I changed the page to show it as Markdown (`Markdown` in `try-it.tsx`, under "Fixed while checking"), but could not look at it again.
   - **Look at:** The message when the products of a card's copy do not start.
   - **Try it:** In a project whose products need a settings file the copy lacks, press Try it.
   - **Should see:** "It could not start", then the reason as short lines with bold names, no `**` marks.
6. **Promise:** Each step has Works and Doesn't work; Doesn't work asks for a few words.
   - **Did:** Saw the steps and both buttons (promise 1); did not press Doesn't work.
   - **Verdict:** Not proven: the words field was not seen (the builder's `issue-686-card-send-back.png` shows it).
   - **Look at:** A step's Doesn't work.
   - **Try it:** Press Doesn't work on a step.
   - **Should see:** A field for a few words and Send back.
7. **Promise:** One step that does not work: Send back puts the card in To do with the step and the words.
   - **Verdict:** Not proven: not tried (the demo's cards have no pull request; only the server test covers it).
   - **Look at:** The card after Send back.
   - **Try it:** Press Doesn't work, write a few words, press Send back.
   - **Should see:** The card in To do with the step and the words in its comments.
8. **Promise:** All steps Works: the card is Ready to merge.
   - **Verdict:** Not proven: not tried.
   - **Look at:** The card after the last step is marked Works.
   - **Try it:** Mark every step Works.
   - **Should see:** The card's answer is Ready to merge.
9. **Promise:** The copy stops when the owner decides, or after an hour unused; Try it opens the same one again until then.
   - **Did:** After the failed starts the copy was taken away (no folder, no extra tab left); my script's `stop` took away the copy, its products' ports and its folders. The hour was not waited.
   - **Verdict:** Not proven: the hour, and "the same one again", were not seen in the page (tests only).
   - **Look at:** A card's Try it twice.
   - **Try it:** Press Try it, then Open again.
   - **Should see:** The same copy, with the same version, in a new tab.
10. **Promise:** The owner's own Kobble, its projects and data are unchanged.
    - **Verdict:** Not proven: the owner's app was not looked at (nothing here reaches it; the copy is `build-3-prototypes/try-<N>`).
    - **Look at:** Your own Kobble after trying a card.
    - **Try it:** Press Try it, stop it, open your own Kobble.
    - **Should see:** Your projects and cards as before.

### Journeys

1. **A person wants to try a card that has no branch.** Opened Factory, #901, pressed Try it. It said why in words. No stray tab was left; no console errors from the feature.
   ![not pushed](factory/runs/issue-686-check-pressed.png)
2. **A person wants to try a card whose products cannot start.** With a branch for #901 on the demo project: the copy was made, started and failed and was taken away. The message shows raw Markdown (promise 5).
   ![products did not start](factory/runs/issue-686-check-starting.png)
3. **A person wants to open the card's version.** Only through the server's `TryIts` (see promise 3); not clicked in the page.
4. Not walked (the page went down): Doesn't work and Send back, all Works, Open again, a screen in reach (the card's other answers: Check it again, Something is broken).

### Fixed while checking

- The reason a copy could not start is the feature check's Markdown text; the page showed it as plain words with `**` and backticks. It is now shown with the product's `Markdown` (`try-it.tsx`). Type check, lint and format pass; **not looked at again in the page** (it went down).

### Later

- The next check should start from fresh products and walk journeys 3 and 4 first.

### Next step

- **Answer:** Check it again
- **Say:** The check could not finish: the page it was using stopped while it was working. Most of the card was not seen in the page this time, only the buttons and the "could not start" messages. A second check will go through the rest.
- **Try for real:** Press Try it on a card with a pushed branch in a project whose product has a page, then Doesn't work with a few words on one step, then Works on every step.
