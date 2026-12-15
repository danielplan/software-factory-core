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

## Result (feature check)

**What was built:** a card in Building that another computer's factory holds gets **Build here** in its panel. It writes a `moved-back` note ("Taken over by <account>'s factory, from <who>'s.", with the branch said when it is pushed) and moves the card to To do; **Back to To do** also ends the claim.

**How to try it:** on the Factory page switch the builder on, open a card in Building that shows another computer's account (in the demo project's stand-in board: #1 to #4), press **Build here**. The card moves to To do and its History reads "Moved back to To do". In the demo, switching the builder on starts a real build of the To do cards, so only do it in a copy with nothing to run.

### Journeys

The demo's builder is off and has no Claude stand-in, so I did not switch it on (it would start real sessions on To do cards #48 and #49). The page only learns who holds a card while the builder is on, so for these journeys I made the page's board read report cards #1 to #4 as held by `acme-owner` (a browser-side stand-in for what the builder's reading gives); every click went to the real demo server.

1. **A person wants to take over a paused card held by another computer.** Steps: Factory, open #1 (paused, usage limit), press Build here. Happened: `POST /api/work/build-here` answered 200; the card moved from Building to To do (To do 2 to 3, Building 6 to 5); the panel shows "Moved back to To do" and History "Moved back to To do"; the server's card read has the note "Taken over by this computer's factory, from acme-owner's." with note type `moved-back`. No new console errors.
   ![the panel with Build here beside Carry on now](factory/runs/issue-447-build-here-button.png)
   ![after pressing Build here](factory/runs/issue-447-after-build-here.png)
2. **A person wants to see Build here only where it applies.** Steps: open #46 (building on this computer), #48 (To do). Happened: no Build here (only Pause on #46, no controls on #48). Build here shows on #1 and #2 only.
   ![a card held here: Pause only](factory/runs/issue-447-card-held-here.png)
3. **A person wants to use it on a phone.** Steps: 390 px wide, open #2. Happened: Build here and Carry on now sit side by side, nothing cut off.
   ![the panel at 390 px](factory/runs/issue-447-narrow.png)

Words in Italian ("Costruisci qui") and German ("Hier bauen") are in the catalogue. Tests near the change pass (claim, card-controls, card-view: 24).

**Not checked:** a card whose branch was pushed (the demo has no origin with branches; the unit tests cover the note's words); the builder then actually starting the taken-over card (would start a real Claude session); the same journeys with the real builder reading, as above; the Italian and German screens in the browser.

### Fixed while checking

- The stand-in text in `packages/server/product.json` and the builder's note said every held card shows Build here; in a copy whose builder is off it does not (the page learns who holds a card only while the builder is on). Said so.

### Later

- With the builder off, a card another computer holds shows no "built on <account>" line and no Build here (`SeenBuilders` is fed only in `BoardWork.work`, `board-work.ts`). Someone whose own builder is off, who wants to hand the card to this computer, has to switch it on first. Probably fine, but worth a card if people ask.
- History shows "Moved back to To do" for a take-over; the note's own words ("Taken over by …", and that a branch has work) are only in the comment on the code host, not on the Factory page.
- Unrelated, already on main: console error "`<button>` cannot be a descendant of `<button>`" from the Sprocket dock (`Face` button inside the "Ask anything" button).

## Knowledge base

Two lessons in `docs/reference/lessons/reading-the-board.md` (which notes let go of a card; the page knows who holds a card only while the builder is on), and a clause on `docs/reference/features/stuck-and-paused-cards.md`. `factory.md` is over its page limit, so it got nothing (the existing size lesson already covers that). No decision record: the choice to add Build here beside the other controls is in this run's Decisions.
