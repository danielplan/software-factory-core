# The feature check uses the real app with the real AI, in a situation made for the feature

Card [#649](https://github.com/danielplan/software-factory-core/issues/649).

## Plan

(The card's agreed plan.)

1. **The check sets up the situation the feature needs** in the copy's own project (an exploration with a technical idea, a small card for the builder).
2. **The real AI does the work** when a card touches the AI; two or three messages when the promise is about how it behaves; the Proof quotes what was said. No scripted or pretend AI.
3. **Only the outside world is made up** (the code host, a release, Claude's usage limit), named in the Proof (#640).
4. **"Not proven" is for what cannot be set up this way**; "needs live AI" is no longer a reason where the copy reaches the AI.
5. **Small and safe**: short AI runs, only when the card touches the AI, everything in the copy, the check stops what it started.

## Reach

- Core: `products/product.ts` (`realAi`: `about`, `how`, optional, next to `standIns`).
- Server: `builder/copy-servers.ts` (`realAiOf`), `builder/copy-products.ts` (`realAiSection` in the check's prompt, only for started products, `{copy}` filled in), `factory/flow-steps.ts` (the check's description), `packages/server/product.json` (`realAi` for the demo project, `standIns` text adjusted).
- Skills: `check-feature` (new `real-ai.md`; `SKILL.md` steps 4 and 8, `proof.md`, `journeys.md`, `limited.md`, `decide.md`, `mocks.md`), `plan/with-prototypes.md`; installed copies in `.claude/skills` and `.agents/skills` made with `installSkills` (identical).
- Docs: new `features/feature-check-copy.md` (stand-ins moved there from `feature-check.md`, and the real AI), `limited-feature-check.md`, `factory-folder.md`, the lessons `what-the-check-cannot-try.md`, new `trying-the-ai-in-a-copy.md` and `trying-kobble-in-a-copy.md` (the demo's Doodle is the real one).
- No dashboard change.

## Tried first (the two things the plan said to find out)

Both tried on this copy's own ports and folders (`build-3-demo-server`), the server started as the factory starts it (`node scripts/kobble-demo-server.mjs`, `PORT` the copy's, `KOBBLE_STAND_IN_BOARD=1`); the launcher passes the whole environment on (`packages/launcher/src/programs.ts`), so a server the factory starts reaches `claude` the same way.

- **Doodle, the real one.** "The board goes blank and redraws each time it re-reads. I think we should use React state for this instead of refetching. What do you think?" said in X-1 (`software-factory kobble say`, `wait`): Doodle answered for real ("I'll check how the basket page loads its data in the prototype. Tap which screen goes blank. …"), within the wait, and showed #642's second problem (a question back that the person is told to tap).
- **The builder on a card in the demo project.** A card made with `card new`, moved to Ready, builder switched on on the Factory page: `take`, `sync`, `implement` and `refactor` passed in about a minute, a commit on `factory/issue-902` in the demo's copy (`README.md`), then `check-feature` ran (and stopped the card: "no Proof", the demo's checker was careless; not this card's business). Nothing reached GitHub (the demo's `origin` is a folder inside it). The four made-up paused cards were left alone. The builder's switch cannot be pressed by a script from outside the page ("Only the factory's page may"), so the check presses it in the page.
- **#638's Live tab on main: not seen.** The Factory board showed the card as "Building" with the builder at work (the Bolt kobold said "Building #902"), but I did not get the card's Live tab open in a few tries through the page, so whether its steps change is not tried here; the next check that does this will. Noticed, not fixed: opening `/build?card=902` while the card builds did not open the card.
- Both stopped afterwards: the switch off (`builder-off` file), the server by its process id, no process of the demo left.

## Decisions

- The field is `realAi` with `about` and `how` (two sentences a person wrote, no env: the demo needs nothing switched on, since the real `claude` is the default). `{copy}` is filled in so `how` can name the demo project's folder (`{copy}-demo-server`) and the command.
- `how` runs the card command with `env -C <demo folder>` (macOS `env` has `-C`), since the check's shell may not start with a `cd`.
- Claude's limit or an unreachable Claude during the check: the check's own session is on the same account, so the factory pauses the card as for any run (`turn.ts` `pauseOn`, which reads a failed run only); the skill says it is neither Not proven nor broken, and `blocked` only when the check's own session keeps going with the AI out of reach.
- No migration: `realAi` is optional, the skills come with every upgrade, and a company's `product.json` is its own.
- No decision record: the decisions index is at the size limit (it may not grow, and splitting 98 entries is not this card's). The "why" of the rule (no pretend AI) is in `feature-check-copy.md`.

## Checks

- `packages/core/test/factory.test.ts` (the field read, refused without `how`), `packages/server/test/copy-products-ai.test.ts` (new, with the stand-in tests moved from `copy-products.test.ts`, whose helper is now `copy-with-shop.ts`: the section names `about` and `how`, only for a started product, `{copy}` filled in, the stand-in beside it still named).
- The card's "tried again this way" checks (#642, #638, a card that touches no AI, no leftovers) are what the next feature checks show; none could be run here without that check running.

## Not seen

The skill text (what the checker does with the real AI) is an agent's judgement and cannot be tested here. #642's and #638's features were not tried again on main here: this branch's check will be the first to use the new text.

## Refactor

Reviewed the diff against its callers: `realAiOf` (copy-servers.ts) beside `standInsOf`, `realAiSection` beside `standInsSection` (copy-products.ts), the one call in `productsSection`, the schema field, and the split of the copy-products tests (shared helper `copy-with-shop.ts`). `realAiOf` and `standInsOf` look alike, but each reads a different field with a different shape and only the two exist, so a shared helper would be an abstraction without a third user: left as it is. Sizes are under the factory's limits (the changed pages and the test file shrank or stayed below them). Nothing changed.

## Later

- The decisions index and the features index sit at the 1200-word limit: the next decision record or feature page needs them split first (the "why" of the real AI lives in `feature-check-copy.md` for that reason).

## Result (the feature check)

### What was built

The feature check can use the real AI: a product's `product.json` says in `realAi` (`about`, `how`) that its copy reaches the computer's signed-in `claude` and how to bring it into a situation; the check's prompt names it for the products it started; `check-feature` has a new `real-ai.md` and steps 4 and 8, `proof.md`, `journeys.md`, `limited.md`, `decide.md` and `mocks.md` follow; the demo (`packages/server/product.json`) declares it; the lesson `trying-kobble-in-a-copy.md` says the demo's Doodle is the real one.

### How to try it

In a copy, open the demo's Explorations, open X-1 and write a technical idea to Doodle; the real answer comes within a minute or two. For the builder: make one small card in the demo project with `card new` / `card move <n> ready` (the demo's own To do cards go to the backlog first), switch the builder on on the Factory page, open the card, and switch it off again.

### Proof

It works as intended: all 8 promises proven (promises 7 and 8 are about what the skill tells a checker, proven by what it says and by tests, not by a screen; see their lines).

1. **Promise:** The check can set up the situation the feature needs in the copy's own project (an exploration, a small card for the builder).
   - **Did:** Following the demo's `realAi.how`: opened X-1 in the page and wrote to Doodle; made the card #902 "Add a closing line to the README" with `card new` and `card move 902 ready` (after `card move 48 backlog`, `card move 49 backlog`), switched the builder on on the Factory page.
   - **Mocked:** Nothing for the AI. The demo's made-up board and paused cards (`KOBBLE_STAND_IN_BOARD`) stood as the outside world and were left alone.
   - **Saw:** The commands work from the demo folder (also without `SOFTWARE_FACTORY_HOME`: `card list` answers the same). The card appeared in To do and was taken by Bolt: ![Bolt building #902](factory/runs/issue-649-builder-on.png)
   - **Verdict:** Proven: both situations could be made with `how` as written.
2. **Promise:** The real AI does the work: Doodle answers a technical idea in the page, no pretend AI.
   - **Did:** In X-1 wrote "The board goes blank and redraws each time it re-reads. I think we should use React state for this instead of refetching. What do you think?"; waited; reloaded.
   - **Saw:** "Thinking it through" while it worked (![working](factory/runs/issue-649-x1-working.png)), then the real answer: steps "Read the product's code", "Too noisy; let me search only source.", "Asked you a quick question: Where do you see the blank-and-redraw?", "Over to you: tap the one that matches." ![answer](factory/runs/issue-649-x1-answer.png) Words do appear after the question. The options of that question were not on the screen, also after a reload: ![reloaded](factory/runs/issue-649-x1-reloaded.png) (see Noticed).
   - **Verdict:** Proven: a real, varying answer read in the page and quoted.
3. **Promise:** When the promise is about how the AI behaves, two or three different messages are tried and the Proof quotes them.
   - **Did:** A second message: "I think we should keep the basket in localStorage and sync it to the server on login. Good idea?"
   - **Saw:** Doodle read the code and "Asked you a quick question: How should the basket reach Mia's laptop?", then said "The question is already on screen, so tap whichever fits." The question on screen was the first one's ("Where do you see the blank-and-redraw? This canvas / Shop prototype / Own words…"). ![second answer](factory/runs/issue-649-x1-second-answer.png)
   - **Verdict:** Proven: two different messages, two real answers quoted (the answers vary: the first asked where, the second asked how).
4. **Promise:** Only the outside world is made up, and the Proof names what was (#640).
   - **Did:** Used the real `claude` for Doodle and the builder; the demo board's four paused cards are the made-up part.
   - **Mocked:** The code host (the demo's `origin` is a folder inside the demo project) and the paused cards. Nothing else.
   - **Saw:** Nothing reached GitHub (the demo project's branch `factory/issue-902` is in its own folder). The builder's commit and run are real.
   - **Verdict:** Proven.
5. **Promise:** #642's promises tried again this way: Doodle gets a technical idea, its real answer is read in the page, and whether words appear after a question is seen.
   - **Did / Saw:** Promises 2 and 3 above.
   - **Verdict:** Proven: tried this way; what turned out odd is under Noticed, not fixed here.
6. **Promise:** #638's unproven promise tried again this way: the real builder works on a small card in the demo project and the Live tab shows its steps changing.
   - **Did:** Opened #902 from the Factory board while Bolt built it, three screenshots over about a minute.
   - **Saw:** The Live tab's trace went from 12 steps ("Step: Take the card", "Step: Sync with main", "Step: Implement", "Running the tests" …) to 14 to 26 ("Step: Refactor", "Step: Check the feature"), "Finished in 18 s", "Finished in 8 s". ![12 steps](factory/runs/issue-649-live-1.png) ![14 steps](factory/runs/issue-649-live-2.png) ![26 steps](factory/runs/issue-649-live-3.png) Then the card stopped as Stuck, as the demo's own checker left no Proof (the demo's, not this card's). ![stuck](factory/runs/issue-649-board-after.png) Not what #638 promised, on main: see Noticed.
   - **Verdict:** Proven: the steps change live in the trace; other #638 findings are under Noticed.
7. **Promise:** A card that does not touch the AI is checked without any AI run; a product that declares no AI and needs a key still ends "Feature check limited".
   - **Did:** Read the installed `check-feature` (`real-ai.md` item 4, `SKILL.md` step 8, `limited.md`; the installed copy equals `packages/skills`), and ran `copy-products-ai.test.ts`, `copy-products.test.ts` and `factory.test.ts` (29 pass): no real-AI text for a product that says nothing or one that is not started.
   - **Saw:** The text says so in those words; the prompt of a product without `realAi` has no real-AI part, so step 8 and `limited.md` apply as before.
   - **Verdict:** Proven for what the skill and the prompt say; how a later checker follows it is its judgement and shows in the next check of a card that does not touch the AI.
8. **Promise:** After the check no server or Claude session it started is still running, and the owner's projects are unchanged.
   - **Did:** Switched the builder off on the page; started no server of my own; looked at the sidebar ("All resting") and at `git status` in the copy and in the demo project.
   - **Saw:** ![builder off](factory/runs/issue-649-builder-off.png) Changes are only in the demo project beside the copy (card #902, branch `factory/issue-902`, X-1's conversation; #48 and #49 were moved to the backlog and back to Ready).
   - **Verdict:** Proven for what I started (a Doodle message, a builder run, a card).

### Journeys

1. **A person wants to hear what Doodle thinks of a technical idea.** Steps: Explorations, X-1, write the idea, wait, reload, write a second one. Happened: real answers, a question card whose options appeared late. Console: only the nested-button error below, already on every page.
2. **A person wants the builder to do one small card.** Steps: Factory, switch Bolt on, open #902, watch, switch off. Happened: the run passed Take the card, Sync, Implement, Refactor and Check the feature in about two minutes, then stopped as Stuck (the demo's checker left no Proof).
3. **A person wants the screens around it to still work** (in reach, not in the card: the Factory board, Home): the board and Home look as before; console as below.

### Noticed (not fixed here, as the card says)

- **#642 on main, real Doodle:** the question "Where do you see the blank-and-redraw?" said "tap the one that matches" with no options visible, also after a reload; they appeared only after a second message, when Doodle's second question ("How should the basket reach Mia's laptop?") said "The question is already on screen" while the options on screen were the first question's. Screenshots: `issue-649-x1-reloaded.png`, `issue-649-x1-second-answer.png`.
- **#638 on main, real builder:** the chip on the board card and in the panel's head stayed "Building" through Take the card, Implement and Refactor (not "<Step> N min"); the board card's line read "Now: Step: Take the card" for two minutes, then "Now: Stopped 15 programs left …" after a reload; the Live tab showed the trace, Pause and "See where it is on the line", and I saw no stage line there (I did not open that link). `issue-649-live-1.png` to `-3.png`, `issue-649-board-reloaded.png`.
- Every page logs two console errors: a button inside a button (the Sprocket dock's "Meet Sprocket and the team" inside the Ask button), a hydration warning.
- The demo's builder says the factory guide `board.md` "isn't in this copy" and its checker leaves no Proof, so a real card in the demo ends Stuck: the demo's copy has no skills installed.

### Not tried

Claude's usage limit being reached or Claude unreachable during a check (no way to make it here without the owner's account): the text in `real-ai.md` says the card waits; the pause itself is the factory's existing behaviour.

### Later

Nothing small enough to fix on the side.

## Knowledge base

- New `features/feature-check-copy.md` (stand-ins moved there, and the real AI) and `lessons/trying-the-ai-in-a-copy.md`; `trying-kobble-in-a-copy.md` corrected (the demo's Doodle is the real one); `what-the-check-cannot-try.md` has the "needs live AI was a guess" lesson; the three kits' lessons now say a product whose copy reaches an AI with no key declares `realAi` instead of a pretend one.
- Suggestion for the factory core (already core text, in general terms): before a check says it cannot reach something, try it in the copy.
