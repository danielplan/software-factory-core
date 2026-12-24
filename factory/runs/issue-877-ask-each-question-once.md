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

## Feature check, round 2 (24 December): done

All five changes of round 1 are made. Each was seen in the running page with
the real AI: one question at a time (two sketches asked for at once: one was
drawn, Doodle said the other follows), "Sends" and Send from the start, a
redraw keeping the sent answer, the hand-off picture after a whole hand-off,
and the control in its own box. Demo explorations X-7 and X-8 and card #908
were made; the builder was never switched on. Hostile and endless sketches
were added to X-8 by hand and taken off again. Nothing new from the owner on
the card.

### Proof

It works as intended: all 13 promises proven.

1. **Promise:** A tap question shows in the chat and on the board; a tap in
   either marks both, and Doodle hears it once.
   **Did:** Tapped in the chat and on the table, double-clicked, and changed an
   answer (round 1).
   **Saw:** Both showed the pick each time, one message reached Doodle.
   ![](issue-877-check-chat-to-board.png) ![](issue-877-check-changed.png)
   **Verdict:** Proven.
2. **Promise:** Only one question is open at a time, and the hand-off waits for
   it.
   **Did:** Asked for two new sketches in one answer; pressed Hand off while a
   sketch waited.
   **Saw:** "The fee slider isn't drawn: only one can wait for an answer." The
   hand-off made no card: "Not ready to hand off yet".
   ![](issue-877-again-two.png) ![](issue-877-again-handoff-refused.png)
   **Verdict:** Proven.
3. **Promise:** Chat answers are separate buttons with numbers, "Recommended"
   in words and own words apart; an answered question stays readable with only
   the pick marked.
   **Did:** Had the real AI ask, then answered by tap; number keys in round 1.
   **Saw:** As agreed, then a green row with a tick.
   ![](issue-877-again-tap.png)
   **Verdict:** Proven.
4. **Promise:** A simple question stays in the chat only, the old choice tool
   is gone, and nothing is put on the board and taken off again.
   **Did:** Real-AI explorations in both rounds (who a page is for, a technical
   trade-off, how many, which order, quiet hours, cancelling unpaid orders).
   **Saw:** Each question once; a simple one as chat buttons only.
   **Verdict:** Proven.
5. **Promise:** Options compare side by side in a table with lines, the
   recommended one marked and the Expert's notes in it; a tap on a column
   equals a tap in the chat.
   **Did:** Asked how the kitchen screen should get new orders, tapped a column.
   **Saw:** One table with the Expert's notes; the column turned green and the
   table stayed. ![](issue-877-check-table-open.png)
   **Verdict:** Proven.
6. **Promise:** When the answer is more than a tap, Doodle makes a sketch with
   a control, set apart from the drawn screen, that reacts while tried; nothing
   is sent until Send.
   **Did:** Asked for quiet hours set with two handles on a day; dragged them
   and used arrow keys. Drag-and-arrange in round 1.
   **Saw:** A day bar with two handles in a light blue box; the list of waiting
   messages followed. ![](issue-877-again-quiet.png)
   ![](issue-877-check-order-reloaded.png)
   **Verdict:** Proven.
7. **Promise:** Send shows in words what will be sent; the sketch keeps the
   sent state, also after a reload and a redraw, and can be sent again.
   **Did:** Sent "Quiet from 23:00 to 09:00", asked for one more message in the
   list, reloaded.
   **Saw:** Still "Answered" and "Sent", handles where they were, the new row
   there. ![](issue-877-again-quiet-redrawn.png)
   **Verdict:** Proven.
8. **Promise:** It works with a mouse, a finger and the keyboard, at phone
   width too.
   **Did:** At 390 pixels wide, dragged a slider by touch and tapped Send
   (touch emulated in Chromium).
   **Saw:** 32 days, the list followed, "Sent", and Doodle heard it.
   ![](issue-877-again-phone.png)
   **Verdict:** Proven.
9. **Promise:** A question only the board can show moves the board to the
   sketch and highlights it, with no chat box.
   **Did:** Seen with real-AI sketches in both rounds.
   **Saw:** Blue ring and "Waiting for you", no box in the chat.
   ![](issue-877-check-board-moved.png)
   **Verdict:** Proven.
10. **Promise:** Own words always count, ticking several stays in the chat, and
    old choice cards can still be answered.
    **Did:** Answered by typing, ticked several, answered an old card in the
    Board gallery (round 1); looked at the gallery again.
    **Saw:** All worked. ![](issue-877-again-gallery-sketches.png)
    **Verdict:** Proven.
11. **Promise:** What needs real data, sign-in or several screens stays a
    prototype.
    **Did:** Asked for a sign-in with real orders (round 1).
    **Saw:** Ways to look at, with "a try-out shows made-up orders, not your
    real ones"; no interactive sketch.
    **Verdict:** Proven.
12. **Promise:** A sketch reaches nothing outside itself; a failing or endless
    one is stopped, with a way to answer in words.
    **Did:** Put a hostile and an endless sketch on a demo board.
    **Saw:** Page, storage, cookie, window, network and leaving blocked; "This
    sketch stopped working. Say your answer in your own words." and the page
    stayed usable. The other sketches on that board stop too until a reload, as
    decision 0110 says. Chromium only, which the decision notes.
    ![](issue-877-again-hostile.png)
    **Verdict:** Proven.
13. **Promise:** The decision reaches the plan and the card, and the hand-off's
    picture shows the sent state.
    **Did:** Sent the quiet hours, had the sketch redrawn, handed it off as
    card #908.
    **Saw:** "The team sent: Quiet from 23:00 to 09:00", and the picture shows
    it. ![](issue-877-again-handoff-picture.png)
    **Verdict:** Proven.

### Journeys

- Set something with a control, send it, have it redrawn, hand it off.
- Ask for two sketches at once, try to hand off while one waits, answer a tap
  question.
- The same sketch by touch on a narrow screen.
- Hostile and endless sketches; the Board gallery.

### Later

- Firefox, WebKit and a real phone were not tried (not installed here).
- Doodle sometimes draws a sketch without naming it in a question: the sketch
  still waits, but the board does not move to it.
- Asked outright for a second question while a sketch waits, Doodle writes it
  as plain text in its answer.
- A sketch nothing was sent from can be redrawn as a plain picture, which
  cannot be tried any more.
- A product's pale `--muted` can make labels in a sketch hard to read.
- Messages typed while Doodle works join the same turn (as on main).

### Noticed

- `packages/dashboard/.env` and `packages/server/.env` have no example file:
  please add one.

### Try it

- **Open:** /explorations
- **Set up:** an exploration with the idea "Let me set quiet hours for our messages by pulling two handles on a picture of a day".

### Next step

- **Answer:** Ready to merge
- **Say:** All 13 points were seen working with the real AI. Sketches were tried in Chrome's engine only, not in Firefox, Safari or on a real phone.
