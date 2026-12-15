# Card #626: Sketches: only real questions are clickable, and the check icon no longer covers the label

Card: https://github.com/danielplan/software-factory-core/issues/626

## Plan (from the card)

- Doodle's tool description and guide: `data-say` only for a real question to the
  team; the screen being drawn stays plain picture, even when it looks like options.
- Inside a way still waiting for its pick, nothing is clickable but Pick this way.
- The check of a clickable spot sits beside the label, never over it.

## Reach

- `frameDocument` (drawing-frame.ts) is used only by `HtmlDrawing`; its new third
  argument defaults to clickable, so every other caller is unchanged.
- `DrawingNode` gives `Say` and `PartPick` to every drawing; the old forms (screens,
  parts) read `PartPick` too, so a waiting way's `data-choices` taps go as well.
  `GoTo` (trying a flow) is given elsewhere and stays.
- The Board gallery (X-6) holds a waiting way with a `data-say` chip (inert), and
  short and long `data-say` chips in the basket sketch.

## Done

- Page: a way still waiting for its pick (`isOpenWay`) gets no `Say` / `PartPick`;
  `frameDocument(html, tokens, clickable)` leaves out the pointer / hover / check styles
  then; `SpotAnswers` shows nothing without a `PartPick`.
- Check icon: `[data-say][data-said]::after`, inline, `margin-left`, in the flow.
- Words: tool description and `exploration-coach.md` (guide not grown: 1376 to 1375 words;
  sentences its tests pin kept, the "hosted or local" aside went).
- Docs: drawings.md, exploration-questions.md, lesson.
- Tests: drawing-frame.test.ts (check in the flow, no styles when not clickable),
  exploration-guide.test.ts.

## Checked

Tests: drawing-frame (dashboard), exploration-guide, doodle-tools, exploration-ask-rules,
drawing-say (server), tsc for both packages, eslint on the changed files.

Looked at in the browser (the frame's own document, made by `frameDocument`, with short, long,
flex-button and block chips, all said): the check sits after each label, nothing overlaps; the
same frame with `clickable` false shows no pointer, tint or check.

![chips with the check after their labels, and the same chips in a waiting way](factory/runs/issue-626-check-and-waiting-way.png)

Not looked at: the running board with the Board gallery (the build session cannot keep a server
running). The feature check should open the gallery's waiting ways (X-6): "Next day" in Way A must do
nothing on click, and the basket sketch's chips show the check after the label.

## Refactor review

Reviewed the diff from `DrawingNode` (`isOpenWay`, `Say` / `PartPick` null) through `HtmlDrawing`
(`frameDocument(..., say !== null)`) and `SpotAnswers`. One owner per rule: the node decides
whether a sketch can be answered from, the frame's styles and the listener follow the same `Say`
context, so they cannot disagree. No new abstraction needed.

- Changed: `SpotAnswers` reads `PartPick` before its early return (no conditional hook call).
- Later: an element with both `data-open` and `data-say` loses its open label's `::after` once
  said (the said check wins). Doodle rarely draws both; left.
Checks: tsc (dashboard), eslint on the file, drawing-frame test.
