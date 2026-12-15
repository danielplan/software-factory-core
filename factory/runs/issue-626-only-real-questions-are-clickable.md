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
