# Card #877: Ask each question once

## Request

[Card #877](https://github.com/danielplan/software-factory-core/issues/877):
Doodle put a choice on the board, took it off and asked the same thing in the
chat. The card holds the agreed plan and the agreed look (a clickable sketch in
its first comment).

## Plan and checks

The card's plan, built in this order, each a commit:

1. One question: `ask` may name the things that show it (`shows`) and its
   recommended answer; a `sketch` kind for board-only questions. The `choice`
   tool goes; `draw` gets a `table` kind (still a `choice` thing on the board,
   so old boards and new tables share one component). Tap in either place
   answers the same record.
2. The page: chat taps as the agreed look, the table, waiting and answered.
3. Interactive sketches: `interactive` drawings with scripts, in Kobble's own
   frame around a script frame (never same-origin), Send outside, the sent
   state kept and pictured from a static snapshot.
4. Guides, decision 0110, feature pages, the Board gallery (X-6).

Checks: server and core tests for each rule; a real browser for the safety
list (page, storage, network, picture, window, leaving, other frame, endless
script); the real AI's three explorations; screenshots beside the agreed look,
also at a phone's width.

Choices made while planning:

- The record of a question is the `ask` on Doodle's message. The board reads it
  from the talk; nothing is copied to the board but `ownWords` (settled in the
  chat) and a sketch's `sent` answer.
- A picture of a sent sketch is made from a static snapshot of its page taken
  at Send, so no script runs while it is made.

### Reach

- The board (table, ways, sketches, choice cards of old boards), the chat in the
  dock, the hand-off's card text and pictures, the hand-off needs, the Expert's
  option notes and Do it tools, the owner's assistant (`owner/talk.ts`), the
  Board gallery X-6.

## Status

done

## Result

Built as planned. Checks: the tests the card reaches, lint, types, format,
borders, dead code and docs checks pass; the factory runs the whole suite.

In the browser (Chromium, the product's stand-ins, the real AI):

- A simple question (X-8) stayed in the chat. A technical trade-off (X-9) gave
  one table and one question; a tap on a column marked both and Doodle heard it
  once. A "how many" (X-7) gave one interactive sketch with a slider and no
  question box; Send said it once.
- A hostile sketch reached no page, storage, cookie, window or network, and
  could not leave for another address; an endless one was stopped and the
  board stayed usable.

Found while checking and fixed: Doodle's sketch ignored `kobble.state`, so it
started over after a reload (the draw tool now refuses that); on a phone the
chat left the board no height at all.

Not tried: Firefox, WebKit, a real phone or touch; dragging parts of a drawn
screen and a two-handled day bar made by the real AI.

Refactor: reviewed the question's record from tool to board and page, the
sketch's frame and Send, and the docs. "Is this a question" and the words a
tap sends were each written twice (server and page): now once, in the core's
`ask.ts`. Three pages still named the removed `choice` tool: fixed. One new
green uses Kobble's `success` name. Tests near the change, types, lint,
borders, dead code, docs and a page build pass; not looked at in the running
page again (it was not running).

## Later

- The agreed look's other new colours are written as values (`#e3f5ee`,
  `#0b7a6d`, `#d5d9e4`), some used before this card too: give them names.

- A product's pale `--muted` and `--accent` tokens make labels in sketches hard
  to read (the drawing frame's own colours are overridden).
- The board's empty-state hint overlapped Doodle's header on a phone before
  the board got its height; worth a look on main.
- `packages/dashboard/.env` and `packages/server/.env` have no example file.
