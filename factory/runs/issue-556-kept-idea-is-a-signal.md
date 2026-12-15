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
