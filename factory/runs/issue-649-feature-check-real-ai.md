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
