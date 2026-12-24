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

## Feature check, round 1 (24 December): back to implementing

Tried in the running page with the real AI (demo explorations X-7 to X-11).
Demo data set up by hand: hostile and broken sketches in X-3, hand-written
questions in X-2, X-3 and X-7. The builder was never switched on.

### Change list, most important first

1. **Two things wait at once.** In X-10 ("set quiet hours myself") Doodle drew
   the interactive sketch, then asked a different tap question in the chat
   ("Should an order confirmation wait during quiet hours too?"). The sketch
   said "Waiting for you" with no question naming it, and the board did not
   treat it as the question. X-8's reminder sketch was left the same way.
   Card: "Only one question is open at a time". Where: `asks.ts`,
   `waitingOnBoard` counts choices and ways but not an interactive sketch
   that nothing was sent from; refuse another question and say to ask it with
   kind `sketch`. ![](issue-877-check-quiet-hours.png)
2. **No "Sends: …" and no Send until a control is moved.** 3 of 4 sketches the
   real AI made (X-7, X-8, X-9) call `kobble.answer` only on a change, although
   the `draw` description says "on load and on every change". The sketch says
   "Waiting for you" with nothing to press, and the default cannot be sent.
   The agreed look shows the line and Send from the start. Make it hold
   whatever the sketch's script does, or make the AI reliably call on load,
   and try it with the real AI. ![](issue-877-check-order.png)
3. **A redrawn sketch loses its answer.** In X-8 I sent "4 reminders", Doodle
   later redrew the sketch: it says "Waiting for you" again, with no "Sent"
   and no Send. In X-9 the redraw turned it into a plain picture that cannot
   be changed or sent again. Card: "Afterwards the sketch keeps the state that
   was sent … and can be changed and sent again".
   ![](issue-877-check-redrawn-after-send.png)
4. **The hand-off picture can be half empty.** Card #909's picture of the
   reminder sketch (redrawn after Send) shows two sliders without their values
   or the timeline, because the script never ran for it. This happens to any
   sketch with no kept `sent.html`. A sent, untouched one is right (card #910).
   ![](issue-877-check-handoff-picture.png)
5. **The control does not stand apart from the drawn screen** in the real AI's
   slider sketches (X-8, X-10): sliders sit inside the same white card as the
   screen. The agreed look puts them in a light blue box with a dashed edge
   above it. Neither the guide nor the `draw` description asks for this.

### Fixed while checking

- With several answers ticked, "Change" showed on every picked row; now once.
- Decision 0110 now says that an endless sketch stops the board's other
  sketches too.

### Seen working (not to be redone, unless a change reaches it)

- Chat taps as agreed: numbers, Recommended, own words apart, green answer
  with tick and Change; number key answers. ![](issue-877-check-table-open.png)
- One record for chat and table, both ways; a double click is heard once;
  Change in the chat moves the column (tried on a question written by hand).
  ![](issue-877-check-chat-to-board.png) ![](issue-877-check-changed.png)
- Ways side by side answer from the chat and from "Pick this way".
- Own words settle a question; hand-off waits for the open one.
- A sketch question moved the board to the sketch, with no chat box.
  ![](issue-877-check-board-moved.png)
- Slider (keyboard, touch) and drag-and-arrange (mouse) redraw the sketch;
  Send, "Sent", "Send again", kept after reload. ![](issue-877-check-order-reloaded.png)
- Safety in Chromium: page, storage, cookie, window, top, network, picture and
  leaving all blocked; words shown as text; a failing and an endless script
  are stopped and the page stays usable. ![](issue-877-check-hostile.png)
- Old choice cards (Board gallery) load and an open one can be answered; the
  gallery's new cases look right. Several ticks stay in the chat.
- A sign-in with real orders went towards a prototype, not a sketch.
- At double pixel density in real Chrome sketches draw correctly. (Playwright's
  emulated density draws them half size: a test browser effect, not a bug.)

### Later

- Firefox, WebKit and a real phone were not tried (not installed here).
- Messages typed while Doodle works join the same turn, and its `draw` calls
  are then refused after `ask` (as on main).
- A product's pale `--muted` makes the day numbers of a slider sketch
  invisible (X-7), as the builder noted.

## Feature check, round 1: fixed (24 December)

1. An unsent interactive sketch counts as the open question, and no second
   sketch is drawn while one waits.
2. An interactive sketch names `starts`, so "Sends: …" and Send show from the
   start. ![](issue-877-fix-untouched.png)
3. A redraw keeps the sent answer; a sent sketch is not redrawn as a plain
   picture. ![](issue-877-fix-redrawn.png)
4. The hand-off picture of a sketch that is run was blank in the factory's
   1-pixel window: it now takes a window that holds the frame, cut to the
   page, and the sketch measures itself again when its frame gets a size (it
   sometimes read 0). A real-browser test holds it (16 runs in a row passed).
   ![](issue-877-fix-handoff-picture.png)
5. A control sits alone in a box Kobble draws light blue; the tool refuses a
   slider outside it. ![](issue-877-fix-box.png)

Checks: the 407 tests the card reaches (403 passed, 4 skipped, 0 failed),
types, lint, format, borders, dead code, duplicates, docs, records.

With the real AI: one sketch asked with `sketch`, its box and Send from the
start, and a redraw keeping "Sent". The second-sketch refusal and the hand-off
picture are held by tests; no whole hand-off was run after the fix.
