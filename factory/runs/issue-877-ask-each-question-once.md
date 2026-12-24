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

in progress

## Result

## Later
