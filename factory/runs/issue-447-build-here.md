# Card #447: Build here: take over a card that another computer's factory holds

Card: https://github.com/danielplan/software-factory-core/issues/447

## Plan (from the card)

- A card another factory holds gets a **Build here** button (English, Italian, German).
- Pressing it writes a `moved-back` note ("Taken over by <account>'s factory"), which ends the claim, and moves the card to To do, so this factory starts it next.
- When the other factory pushed the card's branch, the note says so, and the build carries on from that branch.
- **Back to To do** also ends the claim. The "take over all paused cards" button stays out of this card.

## Done

- Server: `CardControls.buildHere` (`builder/card-controls.ts`, `POST /api/work/build-here`) refuses a card this factory holds or nobody holds (`whoBuilds`); `backToTodo` now writes its word with the `moved-back` mark. `connect-work.ts` gives the controls this factory's name, its signed-in account (`codeHost.signedIn`) and a `git ls-remote` check of the card's branch.
- Page: `canBuildHere` (`card-view.ts`) and a `BuildHere` button in `card-controls.tsx`, beside the card's other controls (Carry on now still works on another computer's paused card). `CardPanel` takes the board's `known` facts (title, column, trace, question, `builtBy`) as one prop. Words in `locales/{en,it,de}/factory.json` (`pause.buildHere`, `pause.buildHereWhy`).
- Tests: `claim.test.ts` (after a take-over note the claim is gone and the next start wins; a pause alone does not let go), `card-controls.test.ts` (Build here, branch said, refusals, Back to To do ends the claim), `card-view.test.ts` (`canBuildHere`).
- Docs: `stuck-and-paused-cards.md`, `factory.md`; the server's stand-in text in `product.json` mentions Build here.
- No migration: nothing a company writes or sets changes.

## Decisions

- Build here is added beside the other controls, not instead of them: Carry on now on another computer's paused card still tells that factory to try again.
- The take-over note names the taker's account; with no signed-in account it says "this computer's factory".
- The branch is looked up with `git ls-remote --heads origin` in the project (the copies fetch from the same origin), not through the pull request: a branch is pushed before its pull request is open.

## Checked

Tests near the change, type checks (server, page), eslint, prettier, knip, the docs check.
Not looked at in a browser: no background commands here, so a server could not be left running for the browser; the stand-in board (`KOBBLE_STAND_IN_BOARD`) has four cards another computer holds, each shows Build here.

## Later

- The top-of-board "Take over N paused cards" button (the card leaves it out).

## Refactor review

Reviewed the whole diff against the plan and its callers (`CardControls` is made in `connect-work.ts` and the tests; `controlsOf` and `canBuildHere` are used by `card-controls.tsx` only; `whoBuilds` now takes any thread with authors, so the server's card read fits it).
One defect found and fixed: a card in To do after Build here or Back to To do read "Moved back to planning" in its status line and History (the `moved-back` note's words), though it is in line to be built. The factory writes no other `moved-back` note, so the words now say "Moved back to To do" (English, Italian, German, and the server's status line). Left as they are: the take-over note's words are English only, like every other note the factory writes on the card; `branchPushed` and `takenOverText` stay local to their files (one caller each).
Tests near the change, type checks and eslint pass again.
