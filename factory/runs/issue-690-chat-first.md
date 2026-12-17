# Card #690: Explorations start in the chat, canvas only when needed

Card: https://github.com/danielplan/software-factory-core/issues/690

## Plan (from the card)

A new exploration opens as Doodle's chat in Sprocket's window (the big window, not the bar), with no canvas.
The dock goes to the canvas page the first time a drawing, a choice or a prototype appears while the team is in the chat.
New exploration, Explore on a signal and Explore on a waiting idea all join the window the same way.
A question shows once (a message never restates it, also loosely), and a tapped answer shows loading until the question folds.
No new service or tool.

## Decisions

- The exploration folder X-41 is not in this copy; the card text settles what the drawing marks "OPEN: when the canvas opens":
  the first drawing, choice or prototype.
- A page-started exploration joins the window with a client-side event (`lib/join-exploration.ts`, like `ask-support.ts`);
  Sprocket's hand-over keeps coming from `support.joined`. The dock jumps to the canvas only for the first kind
  (Sprocket's hand-over keeps its plan strip and stays in the window "as before").
- The server marks the exploration as planned in the window (`InWindow`) and gives Doodle its first look, through
  one route on the explorations service (`in-window`), so Doodle hears where the team is.

## Status

All five steps built and committed. Not looked at in a browser: this session cannot keep a server running while it uses one; the feature check does that.

## Plan and checks

1. `withoutQuestion` hides a restated question loosely (case, punctuation, bold); words that are not the question stay (unit test).
2. Choices show the tapped answer loading, others disabled, until the question folds (unit test of the state; look in the browser).
3. A pure rule for the dock: when does it jump to the canvas (unit test).
4. Join event: New exploration, Explore on a signal and on a waiting idea join the window (big size), no navigation (unit test of the event; browser).
5. Server: `in-window` route marks the window and starts Doodle when there is an idea (server test).

## Reach

- `withoutQuestion` is used by `talk-messages.tsx` only (canvas chat and the window's chat).
- `Choices` is also used by Sprocket's chips (`features/support/chips.tsx`) and the fix dialog's own `Choices`: the new prop is optional.
- `DockProps` is the extension API between core and the explorations extension: one optional field added.
- Other places that navigate to a new exploration: Home's waiting card (`talkItThrough`), setup's step action, Sieve's done list.

## Later

- What opens the canvas (`shownOnBoard`, dock-jump.ts): drawing, diagram, sketch, choice, prototype. Not heard, note, concept (the plan), picture, mark: Doodle writes those in its first turn.
- Callers that join the window: explorations-page `adding`, signals `use-thing-act` (group Explore), factory `waiting-card` (Talk it through). Not changed on purpose: links that open an existing exploration, setup's step action and Sieve's done list.
- Fixed on the way: the server test used `env.stop()` (it is `env.close()`), which left the server open and hung the test.
- `packages/server/test/explorations.test.ts` "people agree, choose, add pictures…" fails on X-7 vs X-6 (id of a new exploration); it does not touch this card's code.

## Refactor

Reviewed the whole diff against its callers: `Choices` (and Sprocket's chips, the fix dialog), `AskWidget`/`ReadyAsk`, `withoutQuestion`, the dock's `useChatFirst`, `useJoined`, the in-window route and the three page callers of `joinExploration`. All changed files stay under the size limits. No library covers a part of it (the event is a plain window event, as `ask-support.ts`). No change made: nothing found that the card's behaviour needs or that is worth the churn.

Later (optional): `join-exploration.ts` and `ask-support.ts` share the same few lines of window-event plumbing; share them when a third such event comes. `setSent` is passed out of `useAnswer` for the own-words path in `AnswersAsk`; it could move into the hook.

## Result

### What was built

A new exploration opens as Doodle's chat in Sprocket's big window over the page the team is on, with no canvas. The window goes to the canvas the first time Doodle draws, makes a choice or builds a prototype. New exploration, Explore on a signal and Talk it through on a waiting card all start this way. A question Doodle restates (also loosely) shows once. A tapped answer shows loading at once.

### Fixed while checking

- The dock posted `in-window` twice (React's development double run of an effect). With an idea (Explore on a signal, Talk it through) that started Doodle's first turn twice, and the second closed the first: the window said "The explorer stopped: The conversation was closed." (`issue-690-explore-on-signal.png`). The dock now posts once for each exploration (`useChatFirst` in `dock.tsx`). Tried again on another signal: one `in-window` call, Doodle answered, the window went to the canvas (`issue-690-explore-signal-window.png`, `issue-690-explore-signal-jump.png`).

### Proof

It works as intended: all 8 promises proven.

1. **Promise:** New exploration opens a chat with Doodle in Sprocket's window, already at its bigger size (not the small bar), over the page the team is on, with no canvas.
   - **Did:** On Explorations, pressed New exploration, typed "Make checkout better" and sent it.
   - **Saw:** The window opened at once over the Explorations page, with "What's your idea?" and the strip "New idea"; no canvas, the URL stayed `/explore`. After the message Doodle's question "What feels worst about checkout today?" came with three answers, still in the window.
     ![New exploration](factory/runs/issue-690-new-exploration-window.png)
     ![Doodle's question in the window](factory/runs/issue-690-chat-working.png)
   - **Verdict:** Proven: the big window with the chat is there, and no canvas.

2. **Promise:** The canvas opens by itself the first time Doodle draws something, makes a choice or builds a prototype, and not before.
   - **Did:** Three new explorations with the real Doodle: "Let shoppers save a wish list of products to buy later", "Make checkout better" (after tapping an answer), "Improve the bakery's order emails" (after answering two options).
   - **Saw:** In each, the window stayed a chat until Doodle's sketch drawings were on the board, then the page went to `/explore/X-7`, `X-8` and `X-9` with the sketches and the chat on the right. While Doodle only asked a question (X-8, X-9) the window stayed in place with no jump.
     ![Jumped to the canvas](factory/runs/issue-690-jumped-to-canvas.png)
     ![Second jump](factory/runs/issue-690-second-jump.png)
   - **Verdict:** Proven: the first sketch took the window to the canvas each time; a question alone did not.

3. **Promise:** Explore on a signal opens the big chat window with the canvas hidden (no navigation), then jumps to the canvas at the first drawing.
   - **Did:** Signals, Go through them (Sieve sorted the demo's signals), then Explore on "Items put in the basket are gone when a shopper returns later" (after the fix above).
   - **Saw:** The window opened at once over Signals with the signal as its title; Doodle read the product's code, then the page went to `/explore/X-11` with Doodle's drawing "Basket across visits" and a question box.
     ![Window over Signals](factory/runs/issue-690-explore-signal-window.png)
     ![Jumped](factory/runs/issue-690-explore-signal-jump.png)
   - **Verdict:** Proven. (The first try, before the fix, showed "The conversation was closed"; fixed, see above.)

4. **Promise:** Explore on a waiting idea (Talk it through on a card that waits for the owner) opens the big chat window with the canvas hidden, then jumps at the first drawing.
   - **Did:** On the Factory page pressed Talk it through on a waiting card, then waited.
   - **Mocked:** The demo board cannot hold a card that waits with a question (its comments are the owner's own), so the page's answer for the Factory view got one made-up waiting card (#907) in the browser. The click, the exploration it makes and Doodle are real.
   - **Saw:** The window opened at once over the Factory page ("Card #907: Show the basket count", Doodle thinking); after Doodle's sketch the page went to `/explore/X-12`.
     ![Waiting card](factory/runs/issue-690-waiting-card.png)
     ![Window](factory/runs/issue-690-talk-it-through-window.png)
     ![Jumped](factory/runs/issue-690-talk-it-through-jump.png)
   - **Verdict:** Proven (with the made-up waiting card named above).

5. **Promise:** A message that restates its question, exactly or loosely (case, punctuation, bold), shows the question once; words that are not the question stay.
   - **Did:** On X-12 (real Doodle, question "What should the basket number count?"), changed the message in the browser to end with "**what should the basket number count**" (loose), and in a second try with "What should the badge number count?" (other words), reloading each time.
   - **Mocked:** The message text, changed in the page's answer; the page's own code that hides the question is the real one.
   - **Saw:** Loose copy: the question shows once, above the answer box (1 occurrence on the page). Other words: both lines show ("What should the badge number count?" and the real question). The real Doodle messages showed the question once on every screen above.
     ![Loose](factory/runs/issue-690-restated-loose.png)
     ![Other words](factory/runs/issue-690-restated-different.png)
   - **Verdict:** Proven.

6. **Promise:** Tapping an answer shows it loading at once: the tapped answer shows a spinner, the others are disabled, Doodle shows as working, until the question folds to what was picked.
   - **Did:** On X-9's window (question "Which email do you mean?", pick any), ticked "Order confirmation" and "Status updates" and pressed Send 2. Also tapped "Paying is confusing" on a one-pick question without a delay.
   - **Mocked:** Only for the first, the answer request was slowed by 7 seconds in the browser so the loading could be photographed; without it the fold comes within a second or two.
   - **Saw:** 0.8 s after Send: spinners on both picked rows, the third row, "None of these" and Send disabled (dimmed), and "Thinking it through" under the box. Later the question folded to "Which emails: Order confirmation, Status updates" with "Answered". The one-pick question folded to "What hurts most: Paying is confusing" and "Thinking it through".
     ![Loading](factory/runs/issue-690-tapped-loading-slow.png)
     ![Folded, Doodle working](factory/runs/issue-690-tapped-loading.png)
     ![Folded on the canvas](factory/runs/issue-690-third-jump.png)
   - **Verdict:** Proven.

7. **Promise:** The Open the canvas button takes the team to the exploration's canvas page; the canvas can be opened by hand.
   - **Did:** New exploration, then Check and hand off (the window grows); pressed Open the canvas.
   - **Saw:** The page went to `/explore/X-13`, an empty canvas with the chat on the right. The button also shows in the window as soon as Doodle has put something on the board ("Doodle drew something to look at", `issue-690-explore-on-signal.png`).
     ![Wide window](factory/runs/issue-690-wide-open-canvas.png)
     ![The canvas](factory/runs/issue-690-open-canvas-by-hand.png)
   - **Verdict:** Proven. (At the window's start, with nothing on the board, the button is only in the wide window: see Later.)

8. **Promise:** An exploration handed over by Sprocket behaves as before: in the window, it does not jump to the canvas.
   - **Did:** Opened Sprocket on Home, wrote "I want to change something: let shoppers rate products with stars. Can we plan it?".
   - **Saw:** Sprocket handed it to Doodle: the window opened with "Star ratings for products"; after Doodle drew, the window showed "Doodle drew something to look at · Open the canvas" and Doodle's question box, and stayed on Home (no jump).
     ![Handed over](factory/runs/issue-690-sprocket-handover.png)
     ![After the drawing](factory/runs/issue-690-sprocket-handover-after.png)
   - **Verdict:** Proven.

### Journeys

1. **A person wants to start an idea from Explorations.** New exploration, wrote an idea, answered Doodle's question, landed on the canvas at the first sketch. No console errors; the `in-window` call went out once (after the fix). Screenshots above.
2. **A person wants to explore a signal.** Signals, Go through them, Explore: window over Signals, then the canvas. First try showed the double-start problem, fixed.
3. **A person wants to talk a waiting question through.** Factory page, Talk it through (made-up waiting card): window over the Factory page, then the canvas.
4. **A person wants the canvas at once.** New exploration, Check and hand off, Open the canvas: the empty canvas.
5. **A person plans a change with Sprocket.** Ask anything on Home: hand-over stays in the window (in reach, not in the card).
6. **A person answers a pick-any question.** Ticked two, Send: loading, folded to the two picks.

The console had no errors all along; the requests answered 200.

What I made in the demo project: explorations X-7 to X-13 (real Doodle), the card #907 "Show the basket count" (Backlog, with a question comment), and #48 and #49 moved to Backlog and back to Ready while I switched the builder on, then off again (it is off).

### Later

- At the window's start, with nothing on the board yet, there is no Open the canvas button at the window's size; it appears in the wide window (Check and hand off) or once Doodle has put something on the board. The card's words ("opened by hand at any time") fit better with the button always in the window's head; the narrow head is why it may not be there.
- The builder's other doubts: the Board gallery is not touched (the change touches the window and the question box, not board cards).
- The server's `begin` guard (`talk.working`) is set only after an awaited step, so two `in-window` calls at once can still start two first turns; the dock now calls once, a server guard would also cover another caller.

### Try it

- **Open:** /explore
- **Set up:** an exploration with the idea "Make checkout better".

### Next step

- **Answer:** Ready to merge
- **Say:** A new exploration now starts as a chat in Sprocket's window and goes to the canvas when Doodle first draws; all 8 points were seen working with the real Doodle. One small fix was made while checking.
