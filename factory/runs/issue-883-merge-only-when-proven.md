# #883 The drawn workflow is the whole logic

Card: https://github.com/danielplan/software-factory-core/issues/883

## The agreed plan

The card's text is the plan (it takes the place of #882). In short: merge only when
everything is proven, the merge is the last step, the map draws every end, no queue
for the checks, one list of what must be proven, Done newest first.

## Plan and checks

- Every ending of every step walked with stand-ins; each card move is an arrow, every
  arrow walked (`flow-drawing.test.ts`).
- Everything proven, each way it is not, main moved, two cards at once, another
  computer merging in between, the owner's Merge (`merge-step.test.ts`).
- By eye: the map with the switch on and off, a card at the last steps, Done order,
  computer and phone width, three languages.

## Decisions taken while building

- The owner's Merge merges at once only when the branch holds the newest main: the
  steps have nothing left to do then. Else the card goes through the line again.
- A step that cannot go on stops the card in Backlog; that is said on the map, not
  drawn as an arrow.
- Main moved three times: Review.
- Done's "newest" is the highest card number: a card keeps no date of when it was done.
- `reverted` in the API and the card events stays, deprecated and never set.
- Old `merge-again` notes are still read.

## Reach

- The line: walk, jobs, take guards, catch-up line, only-pull-request after a pause.
- The result of the feature check: review note marks, board chip, Merge and Merge all,
  Sprocket's Merge.
- The map: chart, step panel, run history, team lines.
- Words: finish tool, check-feature and factory skills, builder setting's help.
- Published: flow step `ends`, `fail.then`, `decision` icon; `reverted` deprecated.

## Main brought in (2026-12-24)

- The card's decision is 0113 (main took 0110 to 0112).
- Main's "no checks ran" words (#677) are said by `proven-step.ts` and `merge-step.ts`;
  its GitHub retries (#849) are in `checks-step.ts`, its `question` stop (#879) in `stopping.ts`.
- A card with no `verify` command to run still merges when the feature check proved
  everything, and says no checks ran: #883 reads "proven" from the check's result only.

## Main brought in again (2026-12-24, asked by the owner)

- Main moved `headOf`, `pushBranch` and `code-host-calls.ts` out of the builder to `src/`; the
  card's `checks-step.ts`, `proven-step.ts` and `merge-step.ts` import them from there.
- Main's wait for missing tools (#693) is kept in `jobs.ts`, beside the card's `stopping.ts`.
- `merge-on-green.ts` stays deleted: main had only changed its imports.
- Checked: type check, lint, format, unused code, copy-paste, import borders, docs checks,
  and the builder, merge, flow and waiting tests (198 passed).

## Refactor (2026-12-24)

- One "does the branch hold the newest main?" for the line and the owner's Merge
  (`merge-step.ts`), one "which step asks to merge?" for the map and its panel
  (`asksToMerge`), and two comments put right.
- Checked: type check, lint, unused code, copy-paste, import borders; the layout,
  Merge button, merge step, drawing and flow view tests.

## Result

What was built: the build line now ends "Open the pull request", "Everything
proven?", "Merge". A card merges by itself only when everything is proven, nothing
runs after the merge, the map draws every end, and Done shows the newest first.

How to try it: Factory, "How it builds" (the map); the switch is on the step
"Everything proven?" and in Review's settings.

Made for the check, in the copy's demo project only, with the real Claude: cards
#912, #913 and #914 (README lines). Its code host is "This computer", so no GitHub.
"Merge by itself" and the builder are off again, the language is as before.

### Proof

Not proven: promise 16.

1. **Promise:** Every move of a card is an arrow of the drawn workflow, and every arrow is walked.
   - **Did:** Ran `flow-drawing.test.ts` and `merge-step.test.ts`, and watched #912, #913 and #914 go along the line.
   - **Mocked:** in the tests, the agent and the code host are stand-ins; the line is the real one. The card asks for this.
   - **Saw:** All passed (31 with `merge-button.test.ts`). The three demo cards moved only as drawn.
   - **Verdict:** Proven: the walk fails on a move with no arrow, and it passes.
2. **Promise:** A card merges by itself only when everything is proven; else it waits in Review.
   - **Did:** With the switch on, built #912 (all provable) and #913 (one promise needs a real iPhone).
   - **Saw:** #912 merged and went to Done. #913 went to Review, "Try this first", with the open line.
     ![#913 in Review](factory/runs/issue-883-check-913.png)
   - **Verdict:** Proven: the two cards ended differently for that reason alone.
3. **Promise:** The builder works only on cards in In progress; the merge is its last step and a Done card has no work left.
   - **Did:** Watched the board while the builder named #912, #913 and #914, then opened #913 in Done and its History.
   - **Saw:** Each was in Building while worked on, #914 labelled "Merge" at the end. The run's last step is `merge`; the Done card shows "Merged".
     ![History of #913](factory/runs/issue-883-check-history.png)
   - **Verdict:** Proven: nothing ran after the merge.
4. **Promise:** The owner's Merge in Review takes the card through the same steps and counts as the yes.
   - **Did:** After #914 merged, pressed Merge on #913, then "Merge anyway".
   - **Saw:** It asked first. #913 went back to Building at "Run the checks", then pull request, decision, merge, Done.
     ![Merge asks](factory/runs/issue-883-check-merge-ask.png)
   - **Verdict:** Proven: merged with a line still open, on the owner's word.
5. **Promise:** The map draws "Everything proven?" with two arrows, Merge, Review and Done, the arrow back from Merge, and where a card is, also while merging.
   - **Did:** Opened "How it builds", for the line and for #912 and #913.
   - **Mocked:** Merge lasts a second or two, so for its picture the page's answer about #913's run said Merge was still going.
   - **Saw:** All of it is drawn; a card's step pulses, Merge too.
     ![switch on](factory/runs/issue-883-check-map-on.png)
     ![card at Merge](factory/runs/issue-883-check-map-merging.png)
   - **Verdict:** Proven: seen in the running page.
6. **Promise:** With "Merge by itself" off the map shows that every card goes to Review; the switch belongs to the decision step.
   - **Did:** Looked with the switch off, opened the decision step and turned it on.
   - **Saw:** Off: "only your Merge" and "every other card". On: "yes" and "no".
     ![switch off](factory/runs/issue-883-check-map-off.png)
   - **Verdict:** Proven: the arrows change with the switch.
7. **Promise:** The System map says the same wherever it shows how the factory builds.
   - **Did:** Opened System and Settings, Stages; searched the docs.
   - **Saw:** Neither screen shows the build steps. The docs that describe the end say the new rule.
   - **Verdict:** Proven: no other screen draws how the factory builds.
8. **Promise:** In Review a card lists what is open, with why and how to try it; the pull request says the same; a card that merged by itself has no "Not proven" list.
   - **Did:** Read #913's card and pull request, and #912's pull request.
   - **Saw:** #913: the same line, reason and "Try it" in both. #912: no "Not proven" list.
     ![Review](factory/runs/issue-883-check-913.png)
   - **Verdict:** Proven: card and pull request agree.
9. **Promise:** Done shows the newest cards first.
   - **Saw:** #914, #913, #912, #43, #42, #41.
     ![Done at phone width](factory/runs/issue-883-check-phone-done-de.png)
   - **Did:** Looked at the board after the three merges.
   - **Verdict:** Proven: highest number first.
10. **Promise:** In English, Italian and German, at computer and phone width.
    - **Did:** Switched the language, opened the map at 1440 and 390 wide, scrolled to its end.
    - **Saw:** The map's names, arrows and intro are translated; at phone width the end is reachable (after a fix below).
      ![Italian](factory/runs/issue-883-check-map-it.png)
      ![German step](factory/runs/issue-883-check-decision-de.png)
      ![phone, end of the line](factory/runs/issue-883-check-phone-end.png)
    - **Verdict:** Proven: the step panel's longer descriptions are English for every step, as before this card.
11. **Promise:** One list: the builder's doubts are answered by the feature check, `done` is refused while one has no verdict.
    - **Did:** Built #913, whose builder could not try the iPhone; ran the refusal test.
    - **Saw:** The check answered it as one of 2 promises, not as a second list. A left-out doubt is refused by name.
    - **Verdict:** Proven: one line in Review, and the refusal test passes.
12. **Promise:** A promise or doubt open, something not checked, limited, waived, no result, or the switch off: Review, with why.
    - **Did:** #913 (open and limited) in the product; the other cases in `merge-step.test.ts`.
    - **Mocked:** in the tests, the agent and the code host are stand-ins.
    - **Saw:** #913 said the check "could only look at part of it and not everything was proven". Every case passed.
    - **Verdict:** Proven: each case ends in Review and merges nothing.
13. **Promise:** A card merges only on the newest main; a red check is fixed with main untouched; after the limit it goes to Review.
    - **Did:** Pressed Merge on #913 after #914 had moved main; the red and limit cases in the tests.
    - **Mocked:** in the tests, the checks' result and main's moves.
    - **Saw:** #913 brought main in ("Bring in the latest main"), ran the checks again and merged.
    - **Verdict:** Proven: seen once for real, the rest by the walk.
14. **Promise:** Two cards check at the same time, neither waits, and the second to merge goes back to the checks once.
    - **Did:** Ran that test; searched for the old queue and its words.
    - **Mocked:** two cards with stand-in agents and checks.
    - **Saw:** It passes; the queue, its words and its page are gone.
    - **Verdict:** Proven: on the real line.
15. **Promise:** Another computer merging in between is noticed without running anything, and a card is made.
    - **Did:** Ran that test.
    - **Mocked:** the other computer's merge.
    - **Saw:** Merged, Done, and a new card asking to check main.
    - **Verdict:** Proven: with the other computer stood in for.
16. **Promise:** The core's full checks run in two copies at once, and the pull request says whether both passed and how long they took.
    - **Did:** Not run: one run alone takes over 9 minutes here, and a command of this check stops at 10.
    - **Saw:** No kept result of two runs at once.
    - **Verdict:** Not proven: nobody has the two results.
    - **Look at:** Two full check runs at once, without the queue
    - **Try it:** Start two cards together and watch both reach the pull request.
    - **Should see:** Both pass their checks, with no test running out of time.
17. **Promise:** The check after the merge, taking a change back out and "built again" are gone, with their words and docs; the decision is written down.
    - **Did:** Looked at Review's settings and the map; read the diff and decision 0113.
    - **Saw:** The switch reads "Merges by itself once everything is proven"; no step after Merge.
    - **Verdict:** Proven: none of the three is offered or described.

### Fixed while checking

- Merge showed "Can stop and ask you", though it never asks.
- On a phone the longer intro pushed the map out of its window; the window now scrolls.
- The step panel's heading stayed English in Italian and German.

### Journeys

1. **A card that can be proven.** #912, To do to Done by itself. No console errors.
2. **A card that cannot.** #913 to Review, Merge, "Merge anyway", through the checks again to Done.
3. **The map**, switch off and on, three languages, computer and phone. No console errors after
   the fixes (one while a fix was half loaded, gone after restarting the page).
4. **Review's made-up cards** (in reach): their chips and lines show as before.
   ![Review](factory/runs/issue-883-check-review.png)

### Feature check limited

Two full check runs at once do not fit this check's command limit.

- Start two cards together: both should pass their checks, with no test running out of time.

### Try it

- **Open:** /factory/flow

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** Merging only proven work was seen working on the demo. Nobody has a result for two
  full check runs at once; if they slow each other down, a check fails and is fixed, and
  nothing wrong gets merged.

## Later

- `hand-over.ts` also reads what the feature check found, for three steps; a file of
  its own if another step needs it.
- History says a step "Passed" also where it ended the card in Review.
- Suggestion for the factory core: `resolve-conflicts` could say that a card which
  moved code must carry main's changes to the old place over by hand.
- The plan asks for the core's full checks in two copies at once, with the result and
  time in the pull request. No result of that run is written here.

## Checks (round 1)

- `environment-pages.test.ts` expects Done newest first, as the card asks.
- `worlds.test.ts` waits for the line in `world.txt`, not only for the file.
- All tests: 2420 passed, 1 failed (the Done order, fixed and passing alone).
