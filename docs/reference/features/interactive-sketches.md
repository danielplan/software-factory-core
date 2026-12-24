# Interactive sketches and the comparison table

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how does a question get a control of its own or a table on an exploration's board, and how is it answered there?

## What it does

**A comparison table** (`draw` kind `table`) sets two or three ways side by
side, a row per point, with the recommendation marked and the sources under
it. Tapping a column answers the question as tapping that answer in the chat
does; the picked column turns green and the table stays.

**An interactive sketch** (`draw` with `interactive`) is a drawing in HTML
with a control of its own: a slider, an order, parts of the drawn screen to
drag or hide, whatever the question needs. Doodle asks it with `ask` kind
`sketch`: the chat shows no question box, the board moves to the sketch and
its card says **Waiting for you**.

- Nothing is sent while trying. Under the sketch one line says what will be
  sent, next to **Send**; then **✓ Sent**, and **Send again** once changed.
- The sent words, the state and a picture of the sketch are kept on the
  drawing (`sent`), so it shows the same after a reload. The hand-off's
  picture shows that state.
- Words written in the chat answer it too.
- The sketch uses `kobble.answer(words, state)` and starts from
  `kobble.state`; the tool refuses one that uses neither.

It runs apart from everything
([decision 0110](../../decisions/0110-each-question-once-and-controls-made-on-demand.md)).
A script that fails or never ends stops the sketch: its last picture stays,
with a line asking for the answer in words.

## Where it lives

- The frame: `packages/core/src/kobble/interactive-sketch.ts`.
- The page: `packages/dashboard/src/extensions/explorations/board/`:
  `interactive-sketch.tsx`, `sketch-messages.ts` (what is heard),
  `sketch-watch.ts`, `sketch-send.tsx`.
- The server: `drawing-html.ts` (checks), `sketch-send.ts`, `table-draw.ts`,
  `answering.ts`, in `packages/server/src/extensions/explorations/`.
