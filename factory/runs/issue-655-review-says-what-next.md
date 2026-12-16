# A card in Review says what to do next

Card [#655](https://github.com/danielplan/software-factory-core/issues/655).

## Plan

(The card's agreed plan.)

1. One answer on top of every card in Review that had a feature check, with one main button: Ready to merge (Merge), Safe to merge and look at one thing after (Merge), Try this first (I tried it, it works), Check it again (Check again), Something is broken (Send back to the builder).
2. Under it, one or two plain sentences: what is wrong or was not seen, and what could happen if merged anyway.
3. What was not seen (why, how to try it) and what was proven are folded under it; with Try this first the how is open.
4. The board card's chip says the answer instead of "N of M not seen"; how many stays in the opened card.
5. The buttons: Check again (check runs again, told what to try for real), I tried it (the owner's word on the card, answer becomes Ready), Send back (the fault is the change, plus the owner's sentence); Merge always works, quieter and asking first when it is not the main one.
6. The check writes the answer; the factory reads it beside the Proof and corrects one that cannot be right; cards already in Review get one from their kept proof; cards with no check keep today's look.

## Reach

- Server: `builder/review-answer.ts` (new: read, correct, the ask texts), `builder/protocol.ts` (the `answer` mark, the `tried` note, `NotSeenSummary.answer`), `builder/not-seen.ts` (`notSeenIn` gives the answer, `notProvenIn` is Merge's ask), `builder/hand-over.ts` (writes the mark), `builder/not-proven.ts` (`leftToTheOwner`: "Something is broken" is excused the not-proven stop), `builder/run-sections.ts` (`bulletText` moved here to avoid a cycle), `builder/jobs.ts` and `builder/pull-requests.ts` (Check again walks from the feature check), `answer-routes.ts` (new: tried, check-again, send-back), `back-to-todo.ts` (moved out of `factory-card.ts`), `factory-card.ts` (the panel's `answer`), `merge-routes.ts` (through `notProvenIn`: Merge asks only when the answer says so; Merge all and Sprocket's Merge follow).
- Dashboard: `answer-look.ts`, `review-answer.tsx`, `use-merge.tsx` (new), `not-seen.tsx` (a fold with an answer), `pull-request.tsx` (its own Merge only without an answer), `card-chip.ts`, `status-sign.tsx`, `stage-row.tsx`, `sign-look.ts` (a green tint), `card-panel.tsx` (the sign never cut short), `card-view.ts`/`card-history.tsx` (the `tried` note), `board-card.tsx`, the schema and three languages.
- Skills: `check-feature` (`answer.md` new, `decide.md`, `proof.md`; §6 moved to `doubts.md` to keep `proof.md` under its limit).
- Docs: `review-answer.md` (new), `merging.md`, `feature-check-proof.md`, the lesson `prove-every-promise.md`; the demo's board (`scripts/kobble-demo-board.ts`, `packages/server/product.json`).
- The Board gallery is the explorations board's cards, not the Factory board (as in #648): no new card.
- No migration: skills are replaced whole at every upgrade and nothing a company writes changes.

## Decisions

- The answer is written as `### Next step` with `**Answer:**`, `**Say:**` and `**Try for real:**` lines, read like the Proof's labels (`bulletText`), by words ("again", "first", "broken", "safe", "ready"), so a slightly different wording still reads.
- Corrections (`decideAnswer`): nothing unseen is Ready to merge; something unseen is never Ready (it becomes Try this first, its sentence dropped); Check it again without "try for real" becomes Try this first. With no Proof there is no answer.
- Something is broken is the one answer that lets a check end `done` with a promise not proven (the owner sends it back or merges anyway); the other answers reach Review through the ways that already exist (limited check, the owner's waiver).
- "I tried it" is a factory-marked `tried` note after the last review-ready one; a new hand-off starts again. It is not offered on Ready to merge.
- Check again is the ask "Please check the feature again…" plus what to try for real; `askedToCheckAgain` (the owner's last words since the hand-over) makes the walk start at the feature check, as an owner's answer does after a stop (`resumeAt`); Implement and Refactor are skipped.
- Send back composes "The feature check found a fault that is still there. Please fix it:" plus the answer's sentence plus the owner's own words.
- The sentence of an answer written by the check is English, like the rest of the Proof; the page words the fallback (no sentence) in three languages.
- The panel's header: the status sign is never cut short (the type menu gives way), since "Nochmal prüfen" was cut at 390 px.

## Checks

- Server `review-answer.test.ts` (new, 13): the answer read (sentences over wrapped lines, the five wordings), the corrections, a card from before the answers (ready / try first), the answer on the note not shown as words, the owner's word and a later hand-off, Merge's ask for each answer, `mergeOne` with Merge-main answers and the others, the three routes (tried, check-again, send-back, with refusals), `askedToCheckAgain`, "broken" excused the stop. `proof-hand-over.test.ts`: a broken Result reaches Review with the answer on its note. `not-seen.test.ts`, `builder-switch.test.ts` follow the new summary.
- Dashboard `answer-look.test.ts` (new): the sentence in three languages, the main button of each answer; `card-chip.test.ts`: the five chips in three languages and the hover.
- By eye, the demo's Factory page: the board (the chips), each answer opened, a mock pull request added in the browser (the demo has no code host) for the Merge cases, German and Italian, 390 px.

## Refactor

Reviewed the diff against its callers: the answer's one place for each rule (`review-answer.ts` reads, corrects and words Merge's ask; `not-seen.ts` gives it to the panel, the board and Merge; the page's `answer-look.ts` words and colours it for the chip and the panel), the three routes and the shared `backToTodo`, the check's resume at the feature check, and the page's merge logic shared through `use-merge.tsx`. Merge, Merge all and Sprocket's Merge all go through `mergeOne`, so the ask has one source. Earlier in the build the lint rules had already pushed the long functions apart (`reviewChip`, `leftToTheOwner`, `reviewPart`, the answer's parts), and `bulletText` moved to `run-sections.ts` to break an import cycle. Nothing more worth changing: no file near a limit, no duplicate, no new library. No code changed in this step.

## Knowledge base

Written in the build: `docs/reference/features/review-answer.md` (new, listed in the features index), `merging.md`, `feature-check-proof.md`, and the lesson in `prove-every-promise.md` ("the same mark can mean three different things"). Nothing more: the design page is over its size limit and may not grow, so the answer box and the green chip are described in `review-answer.md`. `check-docs` holds.

## Result

### What was built, how to try it

Every card in Review that had a feature check now opens with one answer (Ready to merge, Safe to merge and look at one thing after, Try this first, Check it again, Something is broken), one or two plain sentences, and one main button. The board's chip says the same answer in its own colour. What was not seen and what was proven are folded under it. Try it: open the demo's Factory page (Review column, cards #900 to #906): #900 and #901 are "Try this first", #902 "Ready to merge", #903 has no feature check, #904 "Safe", #905 "Check again", #906 "Broken".

### Proof

Not proven: promises 11 and 12.

1. **Promise:** Each of the five answers shows on the board card as a short chip and, opened, as one answer on top with one main button (Merge, I tried it, Check again, Send back to the builder).
   - **Did:** Opened the demo's Factory page, read the Review column, opened #900, #901, #902, #904, #905 and #906.
   - **Saw:** Chips "Try this first", "Ready to merge", "Safe to merge", "Check again", "Broken" in green, amber and red. Opened: #902 and #904 with Merge as the main button, #900 and #901 with "I tried it, it works", #905 with "Check again", #906 with "Send back to the builder".
     ![board](factory/runs/issue-655-check-board.png)
     ![check again](factory/runs/issue-655-check-905.png)
     ![broken](factory/runs/issue-655-check-906.png)
   - **Verdict:** Proven: each answer and its main button as the plan's table says.
2. **Promise:** Under the answer, one or two plain sentences say what is wrong or was not seen and what could happen if merged anyway.
   - **Did:** Read the sentence under the answer on #904, #905 and #906.
   - **Saw:** "Nobody has seen the picture on a shared link yet. If it fails, the picture is missing there and nothing else breaks. Look at it after your next share." and the like; no promise numbers or file names.
   - **Verdict:** Proven: the sentences the check wrote are shown as written.
3. **Promise:** What was not seen (why, how to try it) and what was proven are folded under the answer; with "Try this first" how to try it is open.
   - **Did:** Opened #900 and #901 ("Try this first"), then #904, #905 and #906.
   - **Saw:** On #900 and #901 the "Not seen working" fold is open with why and "Try it:". On #904, #905 and #906 it is closed, with "1 of 2 not seen"; "What was proven" is closed on every card.
     ![try first](factory/runs/issue-655-check-900.png)
   - **Verdict:** Proven: as planned.
4. **Promise:** The board card shows the short answer instead of "N of M not seen"; how many stays in the opened card.
   - **Did:** Compared the board chips with the opened cards.
   - **Saw:** The chips say the answer; "1 of 2 not seen" and "3 of 6 not seen" are inside the opened cards.
   - **Verdict:** Proven.
5. **Promise:** "I tried it, it works" keeps the owner's word on the card, the answer becomes "Ready to merge", and Merge no longer asks.
   - **Did:** On #900 pressed "I tried it, it works"; then added a made-up pull request in the browser and pressed Merge.
   - **Mocked:** The code host: the page's card answer was changed in the browser to hold an open pull request, and the merge call was answered by the browser (no real merge).
   - **Saw:** The answer became "Ready to merge: You tried it and it works.", the card's Activity went from 1 to 2, the board chip turned green. Merge sent the merge at once, with no question.
     ![tried](factory/runs/issue-655-check-900-tried.png)
   - **Verdict:** Proven, with the code host mocked.
6. **Promise:** Merge can always be pressed; when it is not the main button it is a quieter one and asks first with the answer's sentence; when it is the main button it merges at once.
   - **Did:** With the made-up pull request: pressed Merge on #902 and #904, and on #901, #905 and #906; on #906 pressed Cancel, then Merge, then "Merge anyway".
   - **Mocked:** As above.
   - **Saw:** #902 and #904: the request went out at once. #901, #905, #906: Merge is the outlined button; it asked "Not everything on this card was seen working. Merge it anyway?" with the card's sentence; nothing was sent before "Merge anyway"; Cancel closed it; "Merge anyway" sent the merge with the extra flag.
     ![merge asks](factory/runs/issue-655-check-906-merge-asks.png)
   - **Verdict:** Proven, with the code host mocked.
7. **Promise:** "Send back to the builder" takes the owner's sentence if they add one, and works without one.
   - **Did:** On #906 (made-up pull request) typed a sentence and pressed it, then pressed it again with the box empty.
   - **Mocked:** As above.
   - **Saw:** The request carried the sentence the first time and an empty text the second.
   - **Verdict:** Proven for the button and what it sends; what the server does with it is promise 11.
8. **Promise:** Cards already in Review (no answer written) get one worked out from the kept proof; a card with no feature check keeps today's look.
   - **Did:** Looked at #900 and #901 (not proven, no answer written), #902 (all proven) and #903 (builder's list, no feature check).
   - **Saw:** #900 and #901 say "Try this first" with the "Not seen working" sentence; #902 "Ready to merge: Its one point was seen working."; #903 keeps the "2 not seen" chip and the old "Try these yourself before you merge" fold.
   - **Verdict:** Proven.
9. **Promise:** The words are in English, Italian and German, and fit on a phone.
   - **Did:** Opened the board and the cards in German (browser language) and in Italian at 390 px.
   - **Saw:** German chips "Bereit zum Zusammenführen" and "Kann zusammengeführt werden" were cut off on the board (first look). Fixed (see below); now all five fit. Italian cards at 390 px have no sideways scroll, buttons wrap, nothing is cut. German opened cards read well.
     ![german board](factory/runs/issue-655-check-board-de-fixed.png)
     ![phone italian](factory/runs/issue-655-check-phone-it-906.png)
   - **Verdict:** Proven, after the fix.
10. **Promise:** Merge's ask, the board and Merge all follow the answer; nothing merges by itself.
    - **Did:** Ran the server and page tests for the answer (55 tests: reading and correcting the answer, Merge's ask for each answer, the routes, the hand-over of a broken Result) and watched no merge happen without a click.
    - **Saw:** All 55 pass; no merge request left the page except when I pressed Merge.
    - **Verdict:** Proven for what the page does; Merge all and Sprocket's Merge are covered by the tests only.
11. **Promise:** "Check again" starts the feature check again, told what to try for real; the card shows it is being checked; with a real builder in the demo project the answer changes by what it saw. "Send back" puts the card back with the fault as the change.
    - **Did:** Pressed Check again on #905 in the demo as it is: the server refused ("#905 has no open pull request"). With a made-up pull request the page sent the right request, but the answer was made up by the browser, so no card moved.
    - **Saw:** Only the refusal and the request; no card went to To do, no check ran.
    - **Look at:** A card in Review with the answer "Check it again", on a real pull request.
    - **Try it:** Press Check again on it and watch the card go back to the board's To do, then be checked again; on a card handed back with Send back, see the fault in its conversation and the builder picking it up.
    - **Verdict:** Not proven: the demo has no code host, and no mock can stand in for the server's own move of the card.
12. **Promise:** The real feature check writes the answer (`### Next step`) and the cards #649, #641 and #464 would show the answers in the card's examples.
    - **Did:** Read `answer.md`, `decide.md` and `proof.md`; the demo's #900 to #906 stand for those cards.
    - **Saw:** The demo's cards carry made-up answers; no real check has written one before this one.
    - **Look at:** The next card a real feature check hands over.
    - **Try it:** Open the card in Review and compare the answer and its sentence with what the check tried.
    - **Verdict:** Not proven: only the next real check shows how well the check chooses and words its answer; this check's own `### Next step` below is the first.

### Journeys

1. **A person wants to know what to do with each card in Review.** Steps: Factory board, read each chip, open each card. Happened: every answer, sentence and main button as planned; no failed requests; the console showed two errors about a button inside a button in Sprocket's dock, which this branch does not touch (it is on every page). ![board](factory/runs/issue-655-check-board.png)
2. **A person wants to say "I tried it".** Steps: #900, press the button, reload the board, press Merge on a made-up pull request. Happened: answer and chip turned to Ready, Merge sent at once. ![tried](factory/runs/issue-655-check-900-tried.png)
3. **A person wants to merge a card that is not ready anyway.** Steps: #906, Merge, Cancel, Merge, Merge anyway. Happened: asked with the sentence, nothing sent until "Merge anyway". ![ask](factory/runs/issue-655-check-906-merge-asks.png)
4. **A person wants to send a faulty card back, with and without a sentence.** Steps: #906, type, press; again with an empty box. Happened: the right request each time; the card did not move because the server was a stand-in.
5. **A person wants to read the cards in their own language and on a phone.** Steps: German board and cards; Italian at 390 px. Happened: German chips cut on the board, fixed; the rest fits. ![phone](factory/runs/issue-655-check-phone-it-901.png)
6. **In reach, not in the card:** the board's other Review cards (#44, #45) and the Building column, with no feature check and no answer. Happened: unchanged. Not compared side by side with main (no main address was given); judged by the diff.

### Fixed while checking

- German board chips were cut ("Bereit zum Zusam…", "Kann zusammenge…"): now "Zusammenführbar" and "Unbedenklich" (`de/factory.json`, and the chip test). The opened card still says the long forms.

### Later

- The sentence under an answer is English in every language, since the check writes it, like the rest of the Proof (the builder's decision, kept).

### Feature check limited

Needs a code host (a real pull request) and a live builder, which the copy does not have. Not tried:

- Check again and Send back moving a real card and the builder or the feature check picking it up: try them on the first real card in Review whose answer is "Check it again" or "Something is broken".
- A real feature check writing `### Next step`: this one is the first.

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** The answer, the chips and Merge were all seen working. Nobody has yet seen Check again or Send back move a real card. If they fail, the owner sees a refusal and can still merge or ask the builder in words. Try them on the first card in Review that needs it.
