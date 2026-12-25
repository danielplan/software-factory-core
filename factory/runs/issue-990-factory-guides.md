# #990 The factory guides instead of filling in forms

Card: https://github.com/danielplan/software-factory-core/issues/990

## Request

The factory is paperwork and stops too often. See the card: short pages for Bolt, one page per card, stuck only when a person is needed.

## Plan and checks

The agreed plan is on the card. Stages, in its order:

1. Folders `build` and `try-it`, the tools (`done`, `note`, `ask`, `wait_for`), the first message.
2. Try-out with the real AI on #962's code (`34c87cb0`).
3. The page per card and its ticks, Review, the opened card.
4. Trying again by itself, Paused, `ask` kinds, the bar and popup.
5. Head of Review, How it builds with what a step is made of.
6. Old guides, checks and words out; old cards; docs.

Checks: tests for the promises the factory keeps, for reading ticks and a question, for retries and their limits; screens at 1440, 1280 and phone width in three languages.

## Status

done

All six stages are built and committed on the branch.

## Result

Try-out, 25 December, three runs of an agent with only the new try-it pages, the card and #962 at `34c87cb0`:

- Not proven bypassed for a queued card: found in 3 of 3.
- Merge during a Resolve lost: 3 of 3.
- Stop on a card merging by itself: 2 of 3 (the third left it as an open line).
- All three ended `broken` with a page of 700 to 830 words. Good enough, pages unchanged.
- `build` on made-up cards: small in 25 s, middle in 63 s, first messages of 420 and 460 words (the old guides for Build and Try it are about 16,000). Not run side by side with the old way.

In the running demo, 25 December, real AI, Auto-merge on:

- A tiny card whose page was fully ticked merged by itself; one with an open line waited in Review and a person merged it ("Merge anyway").
- A made-up card with nothing to build stopped with a decision and ready answers; an answer by tap and one in one's own words both sent their cards on.
- Bar, popup, Review card, opened card and How it builds looked at at 1440, column heads and the bar at 1280 in Italian and German, bar and popup on a phone in German.

Not seen with the real AI: Try it saying `broken` or `needs you`, a program ending, a full disk, a session without a word (tests cover these).

## Later

- The Stuck bar is only filled while Bolt is switched on (as the Stuck box was before).

## Feature check, 25 December

### Journeys

- Board with Bolt on: Stuck bar (9 and 10 cards, four kinds), column heads, popups, Close card, an answer by tap. Has: seeded stand-in board.
- Real AI, card #916 (demo): Try it `broken`, Build again, then `needs you` with a page without ticks; waited in Review, merged there.
- Real AI, card #917 (demo): a Build session ending without `done` was sent on in the same conversation.
- Opened cards in Review and Done, How it builds, German and Italian at 1280, Italian on a phone.

### Fixed while checking

- Try it ending without writing a page no longer lets a card merge on ticks Build put there: the page is emptied and the card waits in Review (`try-step.ts`, test in `four-steps.test.ts`).
- A Done card's opened panel shows its page again, as the sketch does.
- A paused card is grey and says in a line what it waits for; the sign of a Review card stands on its number row.
- `tsconfig.tsbuildinfo` was changed by the build; put back to main's.

### Later

- "Where it goes" of Try it in How it builds does not name `needs you`.
- An answered card stands in To do until Bolt takes it, not in Building, and its chip still says "Hint sent".
- The out-of-sessions question of old cards says "Continue", the button "Let it try again".

## Change asked on 25 December, 19:32

Done: the three points (finish what could be tried, no giving up early in Try it, pictures that explain) and the clean-up.

### Taken out of what an agent is told

- "An open line is fine" and "Say so and go on" (Try it now leaves a line open only when it really could not see it).
- "Can't tell? Then it needs you" (now: leave that line open).
- "Stop trying" after one failed stand-in sign-in, and "sign in once" (now: look why, try again).
- "Keep the runs short" about the real AI.
- "Round 2 of 3" in the red-tests task.
- "Keep a done finish to one or two short sentences, nothing about tests, pictures or guides" in a merge.
- "Say when you finish" (screenshots) and "under **Noticed**" (settings files): both now "on the card's page".
- "If a run file is absent, reconstruct it" (repository tools), and the unused "The run file" section.
- The `factory` skill's run file with Request, Plan and checks, Status, Result and Later, its status values and its "Ending a run"; the same in the `AGENTS.md` template, `demo`, `plan` and the extension guides.

The limits that catch something that hangs stay (decision 0990).

### Found and fixed while trying

- A page's picture showed "This picture can't be found" on a board kept on this computer, and no picture opened large.
- A card that merged by itself had no page in Done.
- How it builds showed a step's description in English in German and Italian.
- The out-of-sessions question said "Continue", its button "Let it try again".

### Seen in the demo, real AI

- Two tiny cards merged by themselves with Auto-merge on (#918, #919).
- A card in Review from before pages (`npm run demo:case -- old-review`) merged after "Merge anyway".
- A page with a picture: a tap shows it large.
- The Stuck bar with four cards and with one.
- One stuck card of each kind answered (two by tap, two in own words): the Could not finish and Needs something cards reached Review, the decision card was being built, the out-of-sessions card waited its turn.
- How it builds on a phone in English, German and Italian.

Not seen: an upgrade of a real older project, a failure in the middle, a full disk.

Four tests about stopping a server left in a copy (`copy-servers`, `try` tests) fail in this session, on files this change does not touch.

## Second feature check, 25 December

### Journeys

- Real AI, demo cards: #917 (logo, merged by itself, picture on its page), #918 (broken, built again, merged), #919 (needs you, no ticks, merged by hand), #920 (nothing to do), #921 (session without a word), #922 (open line), #923 (no page written).
- Stuck bar with 10, 4 and 1 cards; one of each kind answered; five cards closed from the popup; a real question from Bolt.
- A Review card from before pages, merged. How it builds, board and opened card on a phone and at 1280 in three languages.
- `software-factory upgrade` on an older project made from main's skills and ground rules, with a team's own `check-feature` guide and `our-way.md`.

### Fixed while checking

- The upgrade never named a team's own old guides: it looked for them inside `factory/` (`upgrade/renamed-skills.ts`, test corrected to a project's real layout).
- How it builds named the next step and "the card is unclear" in English in German and Italian.
- A lesson still spoke of reading a run file's Proof.

### Later

- How it builds still shows each step's limit and "What Kobble does" in English in German and Italian, as on main.
- On a phone in German an opened card's close button is cut off when the card carries two marks.
- "Where it goes" of Try it does not name `needs you`.
- An answered card stands in To do until Bolt takes it, then in Building.
