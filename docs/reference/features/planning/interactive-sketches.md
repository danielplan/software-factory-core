# Interactive sketches and the comparison table

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how does a question get a control of its own or a table on an exploration's board, and how is it answered there?

## What it does

Boards made before cards hold these. They open as they were, only for reading:
nothing on them is tapped or sent
([decision 0985](../../../decisions/0985-explore-is-one-open-talk.md)).

**A comparison table** (`draw` kind `table`) sets two or three ways side by
side, a row per point, with the recommendation marked and the sources under
it. Tapping a column answers the question as tapping that answer in the chat
does; the picked column turns green and the table stays.

**An interactive sketch** (`draw` with `interactive`) is a drawing in HTML
with a control of its own: a slider, an order, parts of the drawn screen to
drag or hide, whatever the question needs. A slider or a picker that is not
part of the screen sits alone in a light blue box above it
(`<div data-control>`, drawn by Kobble; the tool refuses a slider outside
it). Doodle asks it with `ask` kind
`sketch`: the chat shows no question box, the board moves to the sketch and
its card says **Waiting for you**.

- Nothing is sent while trying. Under the sketch one line says what will be
  sent, next to **Send**, from the start (`starts`, the answer it holds before
  it is touched); then **✓ Sent**, and **Send again** once changed.
- The sent words, the state and a picture of the sketch are kept on the
  drawing (`sent`), so it shows the same after a reload. The hand-off's
  picture shows that state; with no picture kept, it runs the sketch in the
  same frame to take it.
- Doodle may draw it again: the sent answer stays. A sent sketch is not
  redrawn as a plain picture.
- A sketch nothing was sent from is the open question: no other question and
  no second sketch until it is answered or taken off.
- Words written in the chat answer it too.
- The sketch uses `kobble.answer(words, state)` and starts from
  `kobble.state`; the tool refuses one that uses neither.

It runs apart from everything
([decision 0110](../../../decisions/0110-each-question-once-and-controls-made-on-demand.md)).
A script that fails or never ends stops the sketch: its last picture stays,
with the same look, and a line asking for the answer in words.
The browser saying a resize came too late to be told, which a busy computer
does, is no failure.
A stop counts only for the Kobble that saw it: after an update the card runs
again, and is marked anew if it still stops.
Doodle's notes failing to draw does not stop a card.

Doodle's `look` gives a picture of the board and of one card, taken from the
running page in a browser of its own that changes nothing
(`board-look.ts`), so it sees a card that stopped, is cut off or has no look.

## Where it lives

- The frame: `packages/core/src/kobble/interactive-sketch.ts`.
- The page: `packages/dashboard/src/extensions/explorations/board/`:
  `interactive-sketch.tsx`, `sketch-messages.ts` (what is heard),
  `sketch-watch.ts`, `sketch-send.tsx`.
- The server: `drawing-html.ts` (checks), `sketch-send.ts`, `table-draw.ts`,
  `answering.ts`, in `packages/server/src/extensions/explorations/`.
