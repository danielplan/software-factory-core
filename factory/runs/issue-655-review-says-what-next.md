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

## Result

See the pull request.

### Not seen

- Check again and Send back against a real pull request, and a real feature check walking from the feature check on a card handed back: the demo has no open pull request, so the page showed the refusal ("no open pull request"); the routes, the ask text and the resume step are covered by tests, not run end to end.
- A real feature check writing `### Next step`: seen only in the next real check.
