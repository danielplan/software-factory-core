# Card #556: Sprocket and Doodle say a kept idea becomes a signal

Card: https://github.com/danielplan/software-factory-core/issues/556

## Agreed plan

Sprocket's guide and Doodle's `add_exploration` description say an idea kept
for later is a signal in Signals, never a waiting exploration. The step text
(en, it, de) and the docs say the same. The tool keeps its name.

## Done

- `explorations/support.ts` guide, `idea-tool.ts` description and comments,
  `board-tools.ts` comment.
- Step text in `steps.json` (en, it, de).
- `docs/reference/features/explorations.md` (two places).
- Test in `packages/server/test/parked-idea.test.ts`: guide and tool
  description say signal and never "Waiting".

## Checked

Nearby tests, lint on the touched files, type check, prettier.

## Refactor review

Reviewed the diff against the card and the callers (`parkIdea` in `actions.ts`,
used by Sprocket's plug and Doodle's talks). No code structure change needed:
the wording changes are in the places that say it, and one test covers the
guide and tool description. No leftover "Explorations › Waiting" in code,
docs or step texts.

## Later

- The dashboard's Signals words say "{{id}} is waiting in Explorations" after
  **Explore** on a signal (`locales/*/words.json`, `done.waiting`). Explorations
  no longer has a Waiting list, so that line may be out of date too; not part
  of this card.

## Feature check (Result)

**Built:** Sprocket's guide, Doodle's `add_exploration` description, the
step text (en, it, de) and the docs call a kept idea a signal in Signals.
**Try it:** open the Sprocket dock, ask "Please keep this idea for later: a
dark mode"; Sprocket says it saved it as a signal with its number, and
Signals shows it.

### Journeys

1. **A person wants Sprocket to keep an idea for later.** Steps: open
   Explorations, open Sprocket, type "Please keep this idea for later: a
   dark mode". Happened: while working the dock said "Adding the exploration"
   (a leftover, fixed below); the answer was "I've saved "Dark mode" as
   signal S-0012 in Signals. Nobody will start on it yet. When you want to go
   ahead, open it there and send it on to Doodle to plan." No Waiting list
   mentioned. Answers were the demo's stand-ins. No new console errors.
   ![Sprocket's answer](factory/runs/issue-556-sprocket-answer.png)
2. **A person wants to find the kept idea.** Steps: open Signals from the
   sidebar. Happened: the count went 7 → 8 and "A dark mode" (Idea) is on
   top, "just now". Requests all 200.
   ![Signals with the new signal](factory/runs/issue-556-signals.png)
3. **A person looks for a Waiting list.** Steps: open Explorations. Happened:
   only "Being explored" and the handed-off/dropped fold; no Waiting.
   ![Explorations](factory/runs/issue-556-sprocket-open.png)

### Fixed while checking

- The dock's live line for the tool said "Adding the exploration"
  (`packages/server/src/coach/talk-parts.ts`); now "Keeping the idea as a
  signal".

### Not checked

- Doodle's own step line ("Kept an idea as a signal", it, de): it shows only
  in a running Doodle conversation, which the demo does not have; checked by
  reading the catalogues and the test only.
- The console shows two errors on every page (a button inside a button in
  the shell); they are not from this card.

### Later

- `words.json` `done.waiting` ("{{id}} is waiting in Explorations") after
  Explore on a signal may be out of date (the builder noted it too).

## Knowledge base

Added a lesson to `docs/reference/lessons/steering-a-kobold.md`: when a place is removed, search what kobolds are told for its name.
