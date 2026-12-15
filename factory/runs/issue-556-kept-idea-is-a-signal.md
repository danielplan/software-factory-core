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
