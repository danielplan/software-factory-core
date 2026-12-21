# Run: #794 Stuck cards, three clear kinds

Card: https://github.com/danielplan/software-factory-core/issues/794
Plan: the card (way B of X-42): one Stuck list, four kinds, a typed finish.

## Done

- The typed finish (`builder/finish*.ts`), sent back once, then "ended without saying why".
- Kind chip, stripe, lines and Your move panel (`stuck-kind.tsx`, `stuck-cards.tsx`).
- One list (the old "Factory issues" second list is gone); paused cards counted apart
  in the count line, so none is called "could not finish"; time as `2 h`, `13 d`.
- Demo cards #53 to #56, one of each kind (`examples/acme`).
- Docs, decision 0105, the factory skill's board.md.

## Seen

`issue-794-stuck.png`, `issue-794-stuck-phone.png`: the demo at 1440 and 390 px.
In the demo the Stuck list shows only while the builder is switched on (as before).
To see it, move the demo's To do cards away first, so no real session starts.

## Noticed

- On main: eslint fails in `explorations/expert-asks.ts:215`, knip names `vite` in
  `app/dev-page.ts`, and `check:borders:server` finds 6 violations.

## Refactor

Reviewed the diff and its callers. Fixed two defects, test first: sessions that added
nothing showed as Paused; factory problems the build line found itself claimed to be
reported and were not. Typecheck and 669 nearby tests pass. No structural change.

## Open for the owner

- Merge asks first only for some Review answers; a card that could not be checked may be answered 'Safe to merge'.
- A card whose branch is open by hand is in the list with the red Could not finish
  chip, though it did not give up. The card names no kind for it.

## Result

The Factory page shows stuck cards as four kinds, and the builder ends with a typed finish.
Kobble's own factory problems go to its public board while sending is on, and a card that cannot be checked goes to Review.

### Proof

Not proven: promise 7.

1. **Promise:** One Stuck list with a count line; four kinds, each with its own chip, stripe and icon; grey for Paused, red only for Could not finish.
   - **Did:** Switched the builder on and opened Factory. Demo cards #53 to #56 (made-up board); the real Claude made cards #908 to #913 stop.
   - **Saw:** One list, '3 cards the builder could not finish · 1 paused'. Amber Factory problem, red Could not finish, grey Paused, blue Needs you.
     ![stuck-fixed](factory/runs/issue-794-check-stuck-fixed.png)
     ![three](factory/runs/issue-794-check-three.png)
   - **Verdict:** Proven: each kind looks different, and nothing on a Paused card is red.

2. **Promise:** Each card shows its number as a link, how long ago it stopped, its title and a plain explanation.
   - **Did:** Read the cards; clicked #908's number.
   - **Saw:** '#908', 'just now' / '13 d', title and reason on every card. The number carries the card's address. On the demo's own board that address opens the board without the card, as it does on main.
     ![cardlink](factory/runs/issue-794-check-cardlink.png)
   - **Verdict:** Proven: all on screen. A card in Backlog does not open its panel on the local board (unchanged by this card, see Noticed).

3. **Promise:** Needs you shows one question, why it cannot decide, lettered answers with what they mean, one Suggested, and what is finished.
   - **Did:** Made #908, whose wording only the owner may choose, and ran the builder.
   - **Saw:** 'It will not guess: Which closing line should the README end with…?', 'Why it cannot decide The card says you want to choose the wording yourself…', 'Finished so far I read the card and the root README.md…', A 'A friendly goodbye' (Suggested), B 'A support contact', each with its consequence.
     ![real-ai](factory/runs/issue-794-check-real-ai.png)
   - **Verdict:** Proven: real Claude called finish with these fields (why and consequences added while checking).

4. **Promise:** Picking an answer sends it and the builder goes on.
   - **Did:** Clicked A on #908; on demo #53 clicked B.
   - **Saw:** #908 was built, checked and reached Review. #53 moved to To do with the comment 'Only completed orders'.
     ![after-buttons](factory/runs/issue-794-check-after-buttons.png)
     ![three](factory/runs/issue-794-check-three.png)
   - **Verdict:** Proven: followed to the end.

5. **Promise:** Factory problem shows what failed, what it tried, what it did instead, and Retry.
   - **Did:** Made #909, which needs a program that does not exist.
   - **Saw:** 'The program acme-stamp … is not there … I did not write a stamp by hand', 'It tried I looked for it on the program path…', Retry. Retry on #54 moved it to To do.
     ![real-ai](factory/runs/issue-794-check-real-ai.png)
     ![after-buttons](factory/runs/issue-794-check-after-buttons.png)
   - **Verdict:** Proven: real finish; the tried line was added while checking.

6. **Promise:** A factory problem is reported to the factory as a signal.
   - **Did:** After #909 stopped, opened Signals and let it sort.
   - **Saw:** (First check; the project's own problem.) Under Factory: 'The release stamp cannot be made because its program is missing'.
     ![signal](factory/runs/issue-794-check-signal.png)
   - **Verdict:** Proven: it arrived in this project's Signals.

7. **Promise:** A Kobble problem reaches Kobble, and the card says 'Already reported to Kobble' only when it was sent.
   - **Did:** Installed Retrospectives in the demo, switched sending off, made #908 (a card reporting a dead Retry button) and ran the real Claude. For the sent case, ran the branch's report code on this computer with a made-up board, and gave demo card #54 a stored 'sent' address.
   - **Mocked:** the public board (a made-up one in a script; nothing was published) and #54's stored address.
   - **Saw:** Claude finished #908 as Kobble's own, in general words: 'Retry button on the Factory page does nothing when pressed'. Switch off: nothing sent, no signal, no 'Already reported' line, and Retrospectives lists it with 'Send to Kobble'. The made-up board got '[taken out]: Retry does nothing', the company and folder names removed. #54 with an address shows the line; #54 without one did not.
     ![switch off](factory/runs/issue-794-check3-switch.png)
     ![the two factory problems](factory/runs/issue-794-check3-stuck.png)
   - **Verdict:** Not proven: everything around it behaved, but no real post was made from a factory, because it would publish.
   - **Look at:** A Kobble problem arriving on the public feedback board.
   - **Try it:** After the next stop that is Kobble's own fault, with sending on, look for the post on the feedback board.
   - **Should see:** The post in general words, and 'Already reported to Kobble' on the card.

8. **Promise:** Could not finish shows done, missing, why, a hint box and 'Send and let it try again'.
   - **Did:** Read #55; typed 'Use the orders API' and sent. For a real stop see point 11.
   - **Mocked:** #55's stop is a demo card's stored finish.
   - **Saw:** Why, 'Done count in the API', 'Missing the pick-up points screen', the hint box with its example; sending moved #55 to To do with the hint.
     ![stuck-fixed](factory/runs/issue-794-check-stuck-fixed.png)
     ![after-buttons](factory/runs/issue-794-check-after-buttons.png)
   - **Verdict:** Proven.

9. **Promise:** A card that only ran out of sessions is Paused, not Could not finish.
   - **Did:** Made #911 (one number per session) and ran it.
   - **Saw:** After three sessions and three commits: grey 'Paused', 'It used its three sessions…', 'Done The numbers so far: one, two, three'.
     ![three](factory/runs/issue-794-check-three.png)
   - **Verdict:** Proven with the real Claude.

10. **Promise:** Paused needs only Continue, with an optional hint.
   - **Did:** On #56 typed 'Start with the empty basket' and tapped Continue.
   - **Mocked:** #56 is a demo card.
   - **Saw:** #56 moved to To do with the hint as the comment. The button is enabled with an empty box.
     ![after-buttons](factory/runs/issue-794-check-after-buttons.png)
   - **Verdict:** Proven.

11. **Promise:** A session that ends without the finish is sent back once, then shows Could not finish, 'It ended without saying why'.
   - **Did:** Made #910, which tells the builder not to call finish.
   - **Saw:** The session record shows one 'Your turn ended without calling the finish tool'; the card reads 'Could not finish', 'It ended without saying why.'
     ![three](factory/runs/issue-794-check-three.png)
   - **Verdict:** Proven with the real Claude.

12. **Promise:** Every stop gives a clear reason, never an empty or generic one; an incomplete finish is refused.
   - **Did:** Read every stop above; ran finish.test.ts for the refusal.
   - **Saw:** Every finish stop had its own reason. The one stop from the feature check (#913) reads 'Card #913: one of two promises is proven… so I'm ending with setup.'
     ![913](factory/runs/issue-794-check-913.png)
   - **Verdict:** Proven: no empty or generic reason seen. #913's wording is rough (see Later).

13. **Promise:** A missing way to check is a trade-off in the pull request, never a stop.
   - **Did:** Made #909: check the README on `acme-emulator`, which does not exist, and ran the real Claude through the build line.
   - **Saw:** It reached Review, never Stuck. The card says 'Nobody has seen it on the handheld emulator, which is not available here', with a Try it step. The demo's checker answered 'Safe to merge, look at one thing after', so Merge merged it (in the demo's own git) without asking.
     ![in Review](factory/runs/issue-794-check3-review.png)
     ![after Merge](factory/runs/issue-794-check3-merge.png)
   - **Verdict:** Proven: not stopped, and marked as not seen. Merge asks only for the answers that always ask.

14. **Promise:** The words are there in English, German and Italian, also on a phone.
   - **Did:** Opened Factory in German at 1440 px and Italian at 390 px.
   - **Saw:** All labels translated, nothing overflows. The builder's own words stay as written.
     ![stuck-de](factory/runs/issue-794-check-stuck-de.png)
     ![stuck-it](factory/runs/issue-794-check-stuck-it.png)
   - **Verdict:** Proven.

### Journeys

1. **The owner reads the Stuck list and answers each kind.** Factory, builder on and off; every button pressed. All posts answered 200; console showed only the React DevTools note.
2. **The builder stops for real.** Demo cards #908 to #913, moved To do, builder on, then off. Also moved the demo's To do and In progress cards to Backlog first, and let Signals sort once.
3. **Other widths and languages.** German desktop, Italian phone.
4. **Second look.** After the owner's answer, with the latest main brought in: opened Factory with the builder on, read the four demo cards, clicked #54's number, switched the builder off. No console errors or warnings. Moved the demo's cards #46 to #49 to Backlog first.
   ![the Stuck list today](factory/runs/issue-794-check2-stuck.png)
5. **After the owner's two changes.** Installed Retrospectives in the demo and switched sending off; made #908 and #909, ran the builder, switched it off; opened #909 and merged it. No console errors.

### Fixed while checking

- Needs you shows why it cannot decide, and what each answer means (before: only a hover tooltip).
- Factory problem shows what it tried.
- Code marks in those lines are drawn as code.

### Feature check limited

A real post to the public feedback board was not made: it would publish.

- Kobble's own problem on the board: after such a stop with sending on, look for the post there and for 'Already reported' on the card.

### Later

- Merge does not ask on a card with something not seen when the check answers 'Safe to merge'.
- A problem sent later from Retrospectives does not add 'Already reported' to its card.
- The private-words filter takes out a folder's name but leaves the rest of a file path.
- A stop from the feature check shows its raw first paragraph and no 'It tried'.
- 'It ended without saying why' and its lines are stored in English, also in a German or Italian page.
- `no-company.test.ts` fails in this copy on a 5 GB leftover of card 662, `factory/scratch/small662.sparseimage`; the full check may fail here until it is removed.

### Try it

- **Open:** /build

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** A real report to Kobble's public board was not tried, because it would publish. If it fails, only that report is missing. Merge does not always ask on a card with something unchecked.
