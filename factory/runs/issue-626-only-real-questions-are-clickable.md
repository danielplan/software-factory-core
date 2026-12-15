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

## Result (feature check)

Checked by a checker that did not build it, in the running copy (the Board gallery, exploration X-6, on the demo server; Doodle's answers were the stand-in's).

### What was built, how to try it

A sketch's own screen no longer answers the team's chat: Doodle's tool description and guide say `data-say` is only for a real question to the team; a way still waiting for its pick is only shown (only **Pick this way** is clicked); the check of a said spot sits after its label. Try it: open Explorations, the Board gallery, click the chips of the basket sketch ("Install", "Offer to install it…"), then "Next day" in Way A.

### Journeys

1. **A person wants to click "Next day" in a way that still waits for its pick.** Steps: open Explorations, Board gallery (X-6), click "Next day" in Way A (3 ways waiting). Happened: nothing: no request sent, no check, no message in the chat; the spot's cursor is `auto`, no hover tint. No console errors from the product.
   ![the waiting ways after the click, chat unchanged](factory/runs/issue-626-waiting-way-clicked.png)
2. **A person wants to answer a real question drawn in a sketch, with a short and a long label.** Steps: in the basket sketch (not a waiting way) click "Install", then "Offer to install it for them, with the steps to follow". Happened: each posted `say` with its words, appeared in the chat as the team's message ("We go with a short label", "We go with a long label"), Doodle answered; both chips show the check after the label (computed `::after`: static, inline-block), the long one wraps and the check follows its last word; nothing overlaps. The third spot (not clicked) shows no check.
   ![the basket sketch zoomed: "Install ✓" and the wrapped long label with its check](factory/runs/issue-626-basket-zoomed.png)
3. **A person wants to tap an answer of an open spot, in a sketch that is not waiting.** Steps: tap "Pick a day" under the basket sketch. Happened: `part` request, the sketch updated to the picked answer; 200.
4. **A person wants to pick a way, and then its sketch should answer again** (the way it was in reach, not in the card). Steps: click Pick this way on Way A; then click "Next day" in it. Happened: the other ways went, Way A shows "Picked"; its spot has a pointer, the click posts `say` ("We go with the next day") and the check shows after "Next day".
   ![the picked way with its check, the message in the chat](factory/runs/issue-626-picked-way-clickable.png)
5. **A person wants to see the gallery board as a whole** (screens around it). Steps: open the Board gallery. Happened: all cards load as before; no failed request except the demo prototype's aborted `/api/items` (the prototype reloading, not this change).
   ![the gallery board](factory/runs/issue-626-board-overview.png)

Console: only the two known React nesting errors of Sprocket's closed bar (a button in a button, not in this branch's diff) and "Blocked script execution" lines made by the checker's own probing of the sandboxed frames.

Tests run: drawing-frame (dashboard) and exploration-guide (server): 35 pass.

### Not checked

- Doodle's real behaviour: whether Doodle now draws a screen's chips without `data-say` needs a live Doodle (no stand-in for the model's drawing choice); the tool description and the guide were read and carry the rule, and their tests pin it. The owner can try it with a new exploration that asks Doodle for a way with buttons or chips.
- Not compared with main side by side (no main address, no before-screenshot); judged against the card and the diff.

### Fixed while checking

Nothing.

### Later

- An element with both `data-open` and `data-say` loses its open label once said (the builder's note above).

## Learnings

Written: the lesson on `data-say` and the frame's styles
(`sketches-and-the-products-look.md`); the way to look at a frame without a server
(`browser-tools-for-agents.md`). Both are general, not only this company's: suggested for the core's
maintainer as is (they name no company).
