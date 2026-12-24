# Card #879: the Stuck box shows every stuck card, with its whole question

Card: https://github.com/danielplan/software-factory-core/issues/879

## Plan and checks

The card's agreed plan. Built:

- `ownerAsk` (`builder/protocol.ts`): a comment noted `question` is a question,
  with or without answers. The page shows one without answers as
  **Needs your answer**, whole.
- `stuckOf` (`builder/decide.ts`): Backlog, Building and Review; outside
  Backlog only after a stop, and never while a job is on the card
  (`board-work.ts`).
- The "merged into another" and "main fixed it" stops are noted `question`
  (they were `blocked` and showed cut off as Could not finish).
- The builder switch in the page head wraps on a phone: in Italian and German
  it made the page, and the Stuck box with it, wider than the screen.
- Two stuck cards on the stand-in board (`scripts/kobble-demo-stuck.ts`).

Checks: `dashboard/test/stuck-questions.test.ts` (each writer's real comment to
what the box shows), `server/test/stuck-in-building.test.ts`.

## Reach

- `StuckView.ask` also feeds Home's "waiting for you" line, Sprocket and the
  app API's one-card read: they now get the question for these too.
- The new note on the two stops: `jobs.ts` (stuck, not given up),
  `build-runs.ts` (owner decision). `decide.ts`, the build sign and past builds
  already treat `question` like `blocked`.

## How #693 came to be in Building

Its conversation ends with the failed feature check, so the builder's last step
was `Jobs.stuck`: comment, stuck mark, then the move to Backlog, each a call of
its own. Either the move failed after the mark went on, or the card was moved on
GitHub. The card keeps no record of column moves, so which one is not known.
`lookInProgress` leaves a stuck card where it is.

## Seen on screen

Demo board, coach switch on (it reads the board and starts nothing).

![Stuck box](issue-879-stuck-en.png)
![Building column](issue-879-building-column.png)
![Phone, English](issue-879-en-phone.png)
![Phone, Italian](issue-879-it-phone.png)
![Phone, German](issue-879-de-phone.png)
![Computer, Italian](issue-879-it-wide.png)
![Computer, German](issue-879-de-wide.png)

## Refactor

Read the diff against its callers. Small changes, no new behaviour: the two
question kinds share their looks (`stuck-kind.tsx`), `Reason` takes the kind
its card already worked out, one comment rewrapped. Type check, lint, size and
the Stuck tests pass. No new library.

## Later

- With the builder and the coach both off, the Stuck box is not read at all.

## Result

The Factory page's Stuck box now shows every question the factory asks in full,
with its text box, and lists a stuck card that the board still keeps in
Building. A question with no ready answers is **Needs your answer**.

How to try it: open the Factory page with Bolt or the coach on, and look at
**Stuck**. The demo has a long question (#910) and a stuck card in Building
(#911).

### Proof

It works as intended: all 8 promises proven.

1. **Promise:** A question written by the check before To do (#812's case) is on the page whole, as Needs your answer, and can be answered there.
   - **Did:** Made card #912 in the demo, ran `card agree` with a plan that leaves a decision open (the real AI wrote the question), switched Bolt on, typed an answer in its box and sent it.
   - **Mocked:** #812 itself is on GitHub; the card is a new demo card whose question was written by the same code.
   - **Saw:** "Needs your answer", the whole question ("Are these three tests how you want this card checked (…), or what should be changed?"), "Answer it", "1 question for you" counted apart. Send was off while empty. After sending, #912 left the box, went to To do ("Hint sent"), was built and reached Review.
     ![Stuck box](factory/runs/issue-879-check-box-en.png)
     ![after answering](factory/runs/issue-879-check-answered.png)
   - **Verdict:** Proven: whole question shown, and the answer sent the card on.
2. **Promise:** Every other question the factory writes is shown whole too.
   - **Did:** #913: the real builder asked through `needs_you` (also the way a permission is asked). #914: a comment "Merged into #44." made the real builder stop with its own question. #914 again: the "main already fixed it" words, two paragraphs.
   - **Mocked:** for "main already fixed it" only, its wording was put on #914 as a comment (a merge onto the demo's main was not made); `main-check-step.test.ts` runs the real writer.
   - **Saw:** each question whole, with its paragraphs; #913 with its two answers.
     ![main fixed it](factory/runs/issue-879-check-main-fixed.png)
   - **Verdict:** Proven: nothing cut off in any of them.
3. **Promise:** With ready-made answers it looks as today.
   - **Did:** Looked at #53 and the real #913; clicked an answer on #913.
   - **Saw:** "Needs you", lettered answers with one Suggested, "Pick an answer"; the click sent it.
     ![box](factory/runs/issue-879-check-box-en.png)
   - **Verdict:** Proven.
4. **Promise:** The line under "Stuck" does not count a question as a card the builder could not finish.
   - **Did:** Read the line with several kinds listed.
   - **Saw:** "5 questions for you, 3 cards the builder could not finish, 1 paused", matching the cards below.
   - **Verdict:** Proven.
5. **Promise:** A failed build and an old report with an ask block look as today.
   - **Did:** Looked at #55 and #911; put a report with an old ask block on #914.
   - **Saw:** "Could not finish", "Give a hint, or close the card"; no answers offered. Factory problem (#54) and Paused (#56) unchanged.
     ![old report](factory/runs/issue-879-check-old-report.png)
   - **Verdict:** Proven.
6. **Promise:** A stuck card in Building is also in the Stuck box, and keeps its mark in the column.
   - **Did:** Looked at #911; moved the asking card #913 to In progress, as a person would on the board.
   - **Saw:** both in the box with text box and buttons; in the column #911 reads "Stuck" and #913 "Asks you" (the column's existing mark for a question, not changed here).
     ![Building](factory/runs/issue-879-check-building.png)
   - **Verdict:** Proven.
7. **Promise:** An answer starts a stuck card in Building again; one being built is not listed.
   - **Did:** Answered #913 while it stood in In progress, with the real builder.
   - **Saw:** Bolt "Building #913", gone from the box while built, then in Review.
   - **Verdict:** Proven.
8. **Promise:** It reads well at computer and phone width in English, Italian and German, with a long question.
   - **Did:** Chose each language in Settings and looked at 1440 and 390 wide.
   - **Saw:** the long question wraps whole; no sideways scroll; the Bolt switch fits on the phone.
     ![German phone](factory/runs/issue-879-check-de-phone.png)
     ![German head](factory/runs/issue-879-check-de-phone-head.png)
     ![German](factory/runs/issue-879-check-de-wide.png)
     ![Italian phone](factory/runs/issue-879-check-it-phone.png)
     ![Italian](factory/runs/issue-879-check-it-wide.png)
   - **Verdict:** Proven.

### Journeys

1. **The owner answers the factory's questions.** As promises 1, 2, 6 and 7:
   made #912, #913 and #914 in the demo, with real AI runs for #912 and #913,
   and left Bolt off at the end. No console errors from the product (the three
   403s were the checker's own direct calls).
2. **Home, in reach.** Its "waiting for you" lines still list the stuck cards,
   with the question for #910. Not compared with main side by side.

### Later

- With Bolt and the coach both off, the Stuck box is not read at all (as before
  this card).
- "Merged into another" and "main fixed it" read "The builder asks:" before what
  is a statement.
- Such a stop written before this change keeps its old note and still shows cut
  off as Could not finish.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** Questions now show in full on the Factory page and can be answered there, also for a stuck card in Building. All 8 points were seen working.
