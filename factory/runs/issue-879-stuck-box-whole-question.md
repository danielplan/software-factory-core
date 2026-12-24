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
