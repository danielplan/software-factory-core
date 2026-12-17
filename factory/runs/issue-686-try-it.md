# Card #686: A card in Review can be tried with one press

Card: https://github.com/danielplan/software-factory-core/issues/686

## Plan (from the card)

1. Find why the real AI was missing in #671's check and fix it, with a test on Kobble's own factory and a card that touches Doodle.
2. "Needs live AI" does not reach the owner when the copy has the real AI: the answer becomes Check it again with what to try (also when the check wrote Try this first, and for the builder's doubts).
3. Try it on every card in Review whose product can run, the main button of Try this first: the card's own branch in a copy (demo data, stand-ins, real AI, the feature check's start), the situation the check describes made, the page opened in a new tab, the step it is on shown, a start that fails said in words, the card's number shown in the opened page.
4. What to try as steps on the card, each with Works and Doesn't work (a few words); all work: Ready to merge; one does not: Send back to To do with the step and the words.
5. It cleans up: the copy stops when the owner decides, or after an hour unused; Try it opens the same one again until then.

## Status

Built, checked near the change and tried for real (below). Type check, lint, dead code, copy-paste (0.93%), the docs-follow check and the 41 tests of this card pass; format is clean for every file this card changed. The factory's full verify is its own to run. The first feature check was cut short; the second one (see Result) went through every promise in the running page.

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

## Settled by the second check

The builder's seven doubts are settled in the Proof below: the opened tab after a real press (promise 4), Doesn't work and all Works on a pull request (promises 11 and 12, with a made-up local merge request), the Markdown of the reason (promise 7), the step line (promise 6), the hour (promise 15, with the hour cut to 25 seconds), "needs live AI" (promises 2 and 3, with a made-up Proof), a product other than Kobble's with its own `tryIt` (under Later).

## Noticed

- `packages/core/test/no-company.test.ts` finds words in files this card did not touch (`factory/runs/issue-580-…`, `-606-`, `-661-`, `docs/reference/lessons/checking-the-core.md`), as the run of #678 noted.
- `packages/kits/test/kits.test.ts` "the example company's factory, with the core's kits" expects the example's orders service to start with `npm run start:dev`, while `examples/acme/orders/product.json` says `node pretend-orders.mjs`.
- `npm run check:borders:server` reports six `server-core-not-to-extensions` imports that main has too (`api.ts` → `factory/builder/protocol.ts`, `environment/*`).
- A copy's own place on this computer (its block of 100 ports) can hold a port that a program of another, gone copy still holds (here a leftover `orders` of another copy's `tryout` folder on 20399). Try it said so in plain words each time ("Address 20399 is used by a program from another folder … Stop it there, then press Try again"), but pressing again took the same place, so it failed again until the checker used another card number. A place that is handed out could skip ports that answer.
- Once, in the second start of the same copy, Doodle said "The explorer stopped: The conversation was closed." in the new exploration while two pages of the first run were still open at the same address; "Try again" next to it made Doodle answer. Not seen again; maybe the old pages.

## Refactor

Reviewed the diff against the card. Changes made: `openScreens` is the one start (`withScreens` uses it), the three prompt sections share `startedOnly`, `decideAnswer` hands the live-AI rule to `checkWithRealAi`, the proof types moved to `proof-types.ts` (protocol.ts was at its size limit), and the card route for the type is its own function. Nothing else worth changing.

Reviewed again at the Refactor step (after the check was cut short): `try-it/run.ts` (one start, the feature check's, through `openScreens`; the lifecycle owns one entry per card, the hour, the copy's removal), `copy.ts`, `routes.ts`, the page's `try-it.tsx` / `use-try-it.ts`, and `live-ai.ts` against their callers. Each file keeps one responsibility, none is near the size limit, the hand-off and steps are shared by the server and the page through the proof's fields, and no second way to start a product exists. No change made; no new behaviour.

## Result

The second feature check, by a checker that did not build it, in the running page. The copy's demo project (Acme) has no card with a branch, so the checker made a small project of its own beside the copy (a clone of this repository, a local "This computer" board with one made-up card #9687 in Review with a made-up merge request and two steps, its branch a made-up commit on top of this branch) and pressed Try it in the page against it: a real copy of Kobble started for real, with the real Doodle. It is all taken away again; nothing of the owner's was touched.

### What was built

Try it on a card in Review (server `try-it/`, page `try-it.tsx`): the card's own branch in a copy, its situation made, the page opened in a new tab with the card's number on it, steps with Works and Doesn't work, stopped when the owner decides or after an hour. The check is now told the real AI and stand-ins of a server behind the page, and "needs a live AI" becomes Check it again when the copy has the real AI.

### How to try it

Open Factory, open a card in Review, press **Try it**. In a project whose card has a pushed branch, the card's version opens in a new tab at the page the check named, with "Trying card #N · version …" at the top. Mark each step Works or Doesn't work (a few words, Send back); every step Works makes the card Ready to merge. Stop trying ends it.

### Proof

It works as intended: all 16 promises proven.

1. **Promise:** A card in Review whose product can run has **Try it**, and for Try this first it is the main button; a card with no check has it as its own section.
   - **Did:** Opened Factory in the demo project, then #901 (Try this first), #45 (no check) and #902 (Ready to merge); and the made-up #9687 (Try this first).
   - **Saw:** On #901 and #9687 "Try it" is the dark main button, "I tried it, it works" sits beside it, quiet. On #45 the section has its own Try it button. On #902 Try it sits in the answer box.
     ![#901](factory/runs/issue-686-card-901-open.png)
     ![#45](factory/runs/issue-686-card-45-noanswer.png)
   - **Verdict:** Proven: the pictures show each.
2. **Promise:** A card that touches Doodle, checked in Kobble's own factory: the check is told "the real AI is there", with Doodle, the stand-ins and Try it's words, though only the page is opened.
   - **Did:** Ran this branch's prompt builder (`productsSection`) on Kobble's own factory (this repository's), the way a check on this version would start it, and read the section. For comparison, this very check's own prompt (written by the older installed version) lists Kobble's server and page and has no stand-ins and no real-AI section: the fault of #671.
   - **Mocked:** No feature check was run on this version (a check cannot start another); the section the branch's code writes was read. The addresses were made up.
   - **Saw:** "Stand-ins are switched on in these products …", "The real AI is there in these products, with no stand-in … `Kobble's server` (`server`): … Doodle, the Expert and the builder answer for real …", "The Proof quotes what was said, and "needs live AI" is no reason to call a promise Not proven", and the Try it words ("write Set up as: an exploration with the idea "<the idea, in quotes>"").
   - **Verdict:** Proven: the branch's code, on Kobble's own factory, tells the check what the older check was never told.
3. **Promise:** "Needs live AI" does not reach the owner when the copy has the real AI: the answer is Check it again with what to try, also when the check wrote Try this first; not twice; not without the real AI; not for another reason.
   - **Did:** Ran this branch's `decideAnswer` with the real products of Kobble's own factory (`realAiOf`: "Kobble's server") and a made-up Proof whose promise is not proven for "Doodle needs a live AI key, which the copy lacks".
   - **Mocked:** The Proof (made up); no running check.
   - **Saw:** Check wrote Try this first: `check-again`, "The check said this needs a live AI, but its copy has the real one, so it is checked once more …", "The real AI is there in this copy (Kobble's server): use it … Send the idea to Doodle." Check wrote nothing: the same. Asked once already: `try-first`. A copy with no real AI: `try-first`. Another reason ("needs a phone"): `try-first`.
   - **Verdict:** Proven: each case answers as the card says.
4. **Promise:** Press Try it: the card's version opens in a new tab at the described place without typing a command, and the card's number is shown in the opened page.
   - **Did:** On #9687 (Try this first), pressed Try it. A new tab opened.
   - **Mocked:** The card, its merge request and its branch (made up in a small project beside the copy); the product that started is Kobble itself, for real.
   - **Saw:** The tab opened by itself at the copy's own address (`http://127.0.0.1:20698/explore/X-7`): the exploration with the idea "Let a shopper save a wish list" and, at the top, "Trying card #9687 · version 697f756". The card says "The card's version is running (…) and opened in a new tab."
     ![the opened page](factory/runs/issue-686-opened-tab.png)
     ![the card while it runs](factory/runs/issue-686-card-running.png)
   - **Verdict:** Proven: the page and the number are there.
5. **Promise:** The copy runs with the demo's data, the stand-ins and the real AI, the way the feature check starts it, and the situation (an exploration with that idea, ready for Doodle) is made.
   - **Did:** Looked at the opened page and waited; later, started a copy of this branch with Try it's own code and asked the copy's own server what it holds.
   - **Saw:** The exploration X-7 with the idea in it, and Doodle's own answer, written by the real AI in the copy: "I've sketched three ways to save a wish list, stacked on the board. A: a heart on every product, with one Wish list page. B: "Save for later" inside the cart only. C: several named lists, each shareable by link. Pick the one that feels right, or mix them." (and in the second start: "I sketched three ways to save a wish list. A is a heart on each product with one list page. B is named lists you can share. C is a "save for later" area under the cart. Pick one on the board."). The copy's own server answered with the demo project (To do 48, 49; Building 1 to 5, 46, 47; Review 44, 45 and the made-up #900 to #906, which only the stand-ins make; Done 41 to 43), and `{"card":687,"commit":"2fce770"}` for who it is.
     ![Doodle in the copy](factory/runs/issue-686-opened-again.png)
     ![Doodle in the second copy](factory/runs/issue-686-doodle-second.png)
   - **Verdict:** Proven: the demo's data and the real AI were seen on screen; the stand-ins were seen as what the copy's server holds, not on a page (a start setting has no screen).
6. **Promise:** While it starts, the card says what it is doing.
   - **Did:** Pressed Try it three times and took a picture at once each time.
   - **Saw:** A spinner and "Getting its packages ready…", and, in the second start, "Getting the card's version…", with the steps readable below.
     ![packages](factory/runs/issue-686-real-starting.png)
     ![the card's version](factory/runs/issue-686-starting-again.png)
   - **Verdict:** Proven: two of the step lines were caught on screen.
7. **Promise:** A copy that cannot start says why in plain words, and the steps stay readable; the tab opened at the press is closed again.
   - **Did:** Pressed Try it on #9687 when a program of another copy held a port of the copy's place (twice), and on #45, which has no branch.
   - **Saw:** "It could not start:" in red, then the reason as short lines: "**Kobble's server** (`server`): Address 20399 is used by a program from another folder … Stop it there, then press Try again." with bold names and code names as Markdown, no `**` marks; the two steps stay below with Works and Doesn't work. On #45: "The card's version (the branch factory/issue-45) is not there to try: it was not pushed yet." and "Try it again". No stray tab stayed (the tab list showed only the page).
     ![a start that failed](factory/runs/issue-686-real-progress.png)
     ![the steps below it](factory/runs/issue-686-could-not-start-steps.png)
     ![no branch](factory/runs/issue-686-card-45-failed.png)
   - **Verdict:** Proven: plain words, readable steps.
8. **Promise:** It is the card's version that runs: a change on the branch is seen after the next press.
   - **Did:** After the first start I stopped it, added a commit to the made-up branch that changes a visible word ("SECOND VERSION" in the notice), and pressed Try it again.
   - **Saw:** The first copy said "version 697f756" (the branch's commit 697f7567). The second said "Trying card #9687 · version b5deed4 · SECOND VERSION", the new commit.
     ![the second version](factory/runs/issue-686-second-version.png)
   - **Verdict:** Proven: the new word is on screen, and the version is the branch's.
9. **Promise:** What to try is shown as short steps on the card, with what to do and what to see, each with **Works** and **Doesn't work**.
   - **Did:** Opened #901 and #9687.
   - **Saw:** Each step has a title, "What to do:", "What you should see:" (from the check's Should see), and the two buttons.
     ![the steps](factory/runs/issue-686-card-901-open.png)
   - **Verdict:** Proven.
10. **Promise:** **Doesn't work** asks for a few words.
    - **Did:** Pressed Works on step 1, Doesn't work on step 2.
    - **Saw:** A field "Say in a few words what happened" and a Send back button that stays grey until there are words.
      ![the words field](factory/runs/issue-686-step-doesnt-work.png)
    - **Verdict:** Proven.
11. **Promise:** All steps work: the card becomes Ready to merge, as "I tried it, it works" does; nothing merges by itself.
    - **Did:** On #9687 pressed Works on both steps.
    - **Mocked:** The merge request (a made-up record of the local board).
    - **Saw:** The card's label turned to "Ready to merge", Activity gained "I tried what was not seen and it works. It can be merged.", and the card stayed in Review (not merged). The copy was stopped by it.
      ![ready to merge](factory/runs/issue-686-all-works.png)
    - **Verdict:** Proven.
12. **Promise:** One step does not work: **Send back** puts the card in To do with the step and the words.
    - **Did:** On #9687 (reset to Try this first) pressed Doesn't work on step 2, wrote "On my phone the idea card is cut off at the right edge.", pressed Send back.
    - **Mocked:** The merge request (a made-up record of the local board). The Bolt switch of the made-up project was off, so nothing started on the card.
    - **Saw:** The card moved to To do; its Activity holds "Trying the card's version, this did not work: The exploration on your phone. What to do: Open the same page on your phone. What it should show: Nothing is cut off. What the owner saw: On my phone the idea card is cut off at the right edge."
      ![sent back](factory/runs/issue-686-sent-back-activity.png)
    - **Verdict:** Proven: both the step and the words are on the card.
13. **Promise:** Try it opens the same copy again until the owner decides.
    - **Did:** With the copy running, pressed "Open it again".
    - **Saw:** A second tab at the same address (`:20698/explore/X-7`), the same exploration, the same version; no second copy started.
    - **Verdict:** Proven.
14. **Promise:** The copy stops when the owner decides.
    - **Did:** Pressed Stop trying; later marked every step Works (which decides the card).
    - **Saw:** After each the copy's port stopped answering and its folders were gone. A step that does not work stops it in the server's code (the same list of deciding routes); it was not on at the time, so that one is covered by the test only.
    - **Verdict:** Proven: Stop trying and "I tried it" stop the copy; Send back is covered by the same list.
15. **Promise:** After an hour unused the copy stops by itself.
    - **Did:** Ran Try it's own code (`TryIts`, with its own `after` setting) on the small project with the hour cut to 25 seconds, and watched it.
    - **Mocked:** The hour: 25 seconds, by the class's own setting.
    - **Saw:** It ran (the page answered 200 at its address, "version b5deed4"), and 6 seconds after its time ran out it was "idle", the page no longer answered, and its folders were gone.
    - **Verdict:** Proven for the mechanism; the full hour was not waited.
16. **Promise:** The owner's own Kobble, its projects and its data are unchanged and nothing is left running; no second way to start a product; no trying on the live app.
    - **Did:** After the journeys looked at the copy's demo project, the ports and the folders; read the diff for the start.
    - **Saw:** The demo project's explorations are X-1 to X-6 (the copy's X-7 was made in the copy's own demo folder, which is gone); no copy port answers; the copy's folders and the leftover branch are gone; the copy ran in its own home folder, never the demo's list. The start is `openScreens`, which `withScreens` (the feature check) calls too; the copy's products were the same Kobble server and page with the same stand-ins. The live app was not reachable from here.
    - **Verdict:** Proven for what the copy could reach: nothing of it changed and nothing runs.

### Journeys

1. **A person wants to try a card with a real branch.** Steps: Factory, open #9687, Try it; waited; looked at the new tab and at the card; Open it again. Happened: the tab opened at the exploration with "Trying card #9687 · version 697f756", Doodle answered for real; the card said what runs and offered Open it again and Stop trying. Console: no errors from the feature (one 409 came from my own change of a card file while the server ran, and an error from my own script that set the browser's language).
   ![opened](factory/runs/issue-686-opened-tab.png)
2. **A person wants to see the card's newest version.** Steps: Stop trying, change the branch, Try it. Happened: "Getting the card's version…", then the new commit and the new word on screen; Doodle once said "The conversation was closed." and answered after Try again (see Noticed).
   ![second version](factory/runs/issue-686-second-version.png)
3. **A person wants to say what works and what does not.** Steps: Works on step 1, Doesn't work on step 2 (words, Send back); and, on the card reset, Works on both. Happened: To do with both the step and the words; Ready to merge, not merged.
   ![sent back](factory/runs/issue-686-sent-back-activity.png)
   ![ready to merge](factory/runs/issue-686-all-works.png)
4. **A person wants to try a card that cannot start.** Steps: Try it on #9687 when its place's ports were taken, and on #45 which has no branch. Happened: plain words, steps readable, no stray tab.
   ![the reason](factory/runs/issue-686-card-45-failed.png)
5. **A person wants to see the other cards in Review (in reach, not in the card).** Steps: #45 (no check), #902 (Ready to merge), #901 (Try this first), #9687, in English, German and at 390 px wide. Happened: each shows Try it where it should; in German "Ausprobieren", "Funktioniert", "Funktioniert nicht"; at the phone's width the buttons and steps wrap with nothing cut off. #902 showed a Try it box with a title and nothing under it (fixed, below). Not compared with main side by side (no picture of main from the builder); judged against the card and the diff.
   ![German](factory/runs/issue-686-german-card.png)
   ![phone](factory/runs/issue-686-phone-card.png)
   ![#902 before](factory/runs/issue-686-card-902-ready.png)
   ![#902 after](factory/runs/issue-686-card-902-after.png)

### Fixed while checking

- On a card with an answer and no steps (#902, Ready to merge) the Try it section was a box with only its title; it is now left out while the copy is idle and has nothing to say (`try-it.tsx`, `nothingToShow`). Seen again on #902 in the page.
- The sentence "The card's version is running (…)" printed the commit's 40 characters; it now prints seven, like the notice in the opened page does (`try-it.tsx`). Seen again: "The card's version is running (8e27eca) and opened in a new tab."
  ![seven characters](factory/runs/issue-686-running-short-commit.png)

### Later

- The next feature check of a card that touches Doodle in Kobble's own factory is the first real check run with the new prompt: it should quote what Doodle said and never say "needs live AI". Nothing else breaks if it does not.
- Italian was not looked at on screen (its words have every key English has, by the dashboard's test); German and English were.
- A product other than Kobble's with its own `tryIt` was not tried: none exists in the example company. A product with none opens its page's start (seen with `Open:` only, `/system`), and one with no page shows no Try it.
- The Try it box says "version" and a short commit; a team member who is not a developer may not know that word. It is the same word as in the opened page's notice.

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** Pressing Try it, the steps, Send back, "I tried it" and stopping were all seen working on a real copy of Kobble with the real Doodle. Nobody has seen a feature check run with the new instructions yet: if it fails, the check is again not told that the real AI is there, and nothing else breaks. Look at the next check of a card that touches Doodle.

### Try it

- **Open:** /build

## Record learnings

Knowledge base: the lesson `docs/reference/lessons/trying-a-card-for-real.md` gains two lines (a check cannot prove its own fix; the checker must not edit under a running copy). The feature page, the other reference pages, the server's blueprint and the skills' guides were written with the build. `check-docs` passes.

Later, a suggestion for the factory core (kept general): a check's fix waits until the check has looked at the running page, then the check starts again from fresh products.
