# Card #582: Doodle reads the product with its reading tools, and expected refusals stop arriving as bugs

Card: https://github.com/danielplan/software-factory-core/issues/582

## Plan (from the card)

1. Doodle's guide (`packages/skills/guides/exploration-prototype.md`) says plainly that looking at the product (listing, counting, showing lines, searching) uses its reading tools (Read, Grep, Glob), never a command.
2. `fileRefusals` (`packages/server/src/extensions/explorations/refusals.ts`) no longer files refusals that are the protection working: a command naming the product's main folder, a `.env` file, a push. It gets the product's folder.
3. Any other refusal is still filed; the protection (`rightsFor` in `turn-prompt.ts`) stays the same.

Checks: unit tests in `packages/server/test/doodle-refusals.test.ts`; the guide's words checked by a test where one already reads the guide.

## Done

- `fileRefusals(signals, project)` skips refusals `isExpected` names (a Bash command naming the product's folder, a `.env` file for any tool, `git push`); `routes.ts` passes `options.project`. Tests in `packages/server/test/doodle-refusals.test.ts`.
- Guide `exploration-prototype.md` says to look at the product with Glob, Grep and Read, never a command; it stays under its 480-word cap (`exploration-guide.test.ts`).
- `docs/reference/kobolds.md` follows (that page is at its size limit: it may not grow).

Not checked: a real replay of a prototype build in an exploration (needs the owner's AI key; not in this copy). The refusal list is read from the permission result, whose command is cut at 200 characters: a command that names the folder only after that is still filed (the safe side).

Knowledge base: nothing more to change, because the one page that describes this (`docs/reference/kobolds.md`) was updated in the same commit and no new pattern or decision came out of it.

## Later

- Keep `isExpected` (refusals.ts) in step with the deny rules in `rightsFor` (turn-prompt.ts): a new deny rule there needs its twin here, or its refusals arrive as bugs again.

## Refactor review

Reviewed the diff (`refusals.ts`, `routes.ts`, `turn-prompt.ts`, the guide, tests) against its one caller (`servedExplorations`). One change: `isExpected` is local to `refusals.ts` (no other caller; the unused-code check flags an unused export). Nothing else worth changing: the rules are two small patterns beside the function that uses them; a shared module with `rightsFor` would add coupling for no second user. Checks: refusals tests, type check, knip.

## Result (feature check)

**Built:** `fileRefusals` no longer files a refusal that is the protection working (a Bash command naming the product's folder, a `.env` file for any tool, a `git push`); every other refusal is still filed. The guide `exploration-prototype.md` tells Doodle to look at the product with Glob, Grep and Read, never a command.

**How to try it:** in an exploration, ask Doodle for a prototype and watch it read the product without a command naming the product's folder. Without an AI key this cannot be done here; see below.

### Journeys

1. **A person wants the three refusals from the card to stop arriving as bugs.** Steps: ran the three refused commands from signals S-0039, S-0041 and S-0042, with the product's folder, through `fileRefusals` (a script outside the product, in `factory/scratch`). Happened: nothing was filed.
2. **A person still wants a real refusal to reach Signals.** Steps: the same function with `rm -rf` in the copy's folder and an Edit outside the copy. Happened: both were filed. The tests (`doodle-refusals.test.ts`, `exploration-guide.test.ts`: 18 passing) also cover the lookalikes `<product>-prototypes/…`, `process.env` and `git status # no push`, which are filed.
3. **A person wants the pages around it to still work.** Steps: opened Home, then the exploration X-1 from "Continue". Happened: both load, every request answered 200. ![Home](factory/runs/issue-582-home.png) ![Exploration X-1](factory/runs/issue-582-exploration.png)

### Not checked

- A real replay of a prototype build: it needs an AI key, and the product declares no stand-in for it. So the main effect (Doodle choosing its reading tools and no longer being refused) was not seen live; the guide's words and the filter are tested, and the filter was run on the card's own commands. The owner can try it with a prototype request in any exploration and look at Signals afterwards.
- The refusal's command is cut at 200 characters (the builder noted it): a command naming the folder only after that is still filed.

### Fixed while checking

Nothing.

### Later

- Keep `isExpected` (refusals.ts) in step with the deny rules in `rightsFor` (turn-prompt.ts), as the builder noted.

### Noticed

- The browser console on every page shows "`<button>` cannot be a descendant of `<button>`" (hydration error): the face button "Meet Sprocket and the team" sits inside the "Ask anything" button of the Sprocket dock. It is not from this card (no dashboard file changed).
