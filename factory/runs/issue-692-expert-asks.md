# The Expert asks one question before drawing, and Why? explains

Card [#692](https://github.com/danielplan/software-factory-core/issues/692).

## Plan

(The card's agreed plan.)

1. A new Expert step, "ask", before drawing: once per exploration before the first drawing, once more before hand-off only when something important is still assumed; its own guide (`expert-asks.md`); one question or `{"question": null}`.
2. Shown as a question, not a point: one Expert chat message with the question and "I'm asking because the plan assumes …"; no Fix it / Keep it; the team answers by writing (or "skip"); Doodle hears both and does not draw the first prototype before the answer.
3. "Why?" explains: a short Expert turn (`expert-answer.md`): why it matters here, one worked example, the named principle, six short lines at most. A remark may be answered the same way.
4. Guides stay slim: the checking guide only points to asking; the "no textbook case" bar stays.
5. Nothing company-specific in a guide (decision 0049).

## Reach

- `Said` (core, `conversation.ts`) gets `question`; the dashboard keeps its own copy of the message shape (`api/schemas/explorations.ts`): added there too. Every reader of `conversation.md` goes through `talkFrom`, so older chats read as before.
- The Expert's look, the new ask and Why? all start the same kind of read-only conversation: `expert-run.ts`, used by the three.
- `BoardTools.act` may now answer with a promise (the gate waits for the Expert's turn): `ThingsOn`, the draw and arrange tools follow; the Expert's own tools (`expert-tools.ts`) still answer at once and fit.
- `PointActs` (the Expert's buttons) gets `thinking`: Why? shows "Expert is thinking…" while it explains.
- The usage log's `expert-said` event carries the question; a new `expert-asked` event carries which model asked, the question, what it takes for granted, what would change and the next ones it kept.
- Dashboard: one new message kind in the chat (`expert-question.tsx`); `Member` moved to its own file so both use it. Words in en/it/de (`expert.question.*`).
- No change to what a company writes or runs: no migration. The guides are read from the skills package, so an upgrade brings them.

## Decisions

- **Hook**: in Doodle's tools, not as a moment of the Expert. A first drawing is `draw` (html) or `choice` (the ways), or `prototype start` from a way/choice. The tool runs the ask turn, posts the question and refuses Doodle with it ("do not draw yet"); the answer comes from the team's next words. This also makes "Doodle waits" true without a guide change (Doodle's guide is over the size limit anyway).
- **First plan**: the exploration's idea is required; the plan card may be thin: the Expert reads what exists and the guide says to ask nothing when nothing filled in would change the plan. "First drawing" is read from the board (no drawing, choice or prototype yet), so nothing is stored for it and an exploration that is further along is not asked.
- **Before hand-off** (chosen, kept simple): when Doodle calls `hand_off`, the ask turn runs once more with a prompt that says what the team answered and to ask only about what is still assumed and important, else null. Once per exploration: a question with `when: "hand-off"` in the chat, or a turn that had nothing (kept in memory: after a restart it may ask once more, and then mostly says nothing). The Hand off button is not gated.
- **Open or answered** is kept on the message (`question.answered`), set when the team writes anything but an `@Expert` question (`teamSaid`, in `say`). Reading it from message order failed: a reply typed while Doodle writes is kept before the Expert's message.
- **Rights and model**: the ask reads only (`Read`, `Grep`, `Glob`, no web, no shell): it looks in `docs/`. Same model as the Expert's other turns (the model for talking); the usage log's `expert-asked.model` says which. Four minutes at most.
- **Why?**: one turn, no tools (it answers from the point and the chat), the whole Expert guide (`expert-answer.md`, "When they press Why?"), six lines at most: a longer answer is asked again once, then cut. When the turn fails, the point's own `why` line is the reply, as before.
- **A remark**: Why? explains the worry; the team writes back in the chat like any words (Doodle hears them). No separate answer box.
- **"Jumps in" off**: the Expert asks nothing by itself (it only answers `@Expert`), like its checks.
- **Guides**: `expert.md` got a one-line pointer and gave back as many words elsewhere (it is over the size limit and may not grow).

## Checks

- `core/test/conversation.test.ts`: the question is kept and read back; one that does not read leaves the words.
- `server/test/expert-asks.test.ts` (new): the answer is read and a part too long or a prototype letter is sent back; the guide carries the wording rules; a question before the first choice (its turn: read-only, only `Read/Grep/Glob`, idea in its prompt), Doodle refused and nothing drawn, the team's words answer it, Doodle hears it and draws; nothing to ask goes straight to drawing and asks once only; a second try while open is refused; "jumps in" off asks nothing; a board past its first drawing asks nothing; a first prototype waits too, and hand-off asks once more and not again; the usage log keeps the question.
- `server/test/expert-decides.test.ts`: Why? explains (a turn with no tools, not the point's line); falls back to the line when the turn fails.
- The situations the asking guide was tried on are not in the repository (the card's trial used frozen situations): nothing here replays them.

## Not proven

- The guide on situations it has not seen, and the Check's two explorations with the real Expert and Doodle: a copy has no AI key. The tests play the Expert's answers.
- The flow in a browser with the real Doodle. The screenshots show the chat with messages made up in the demo's `conversation.md` (the page code is the real one).

## Pre-existing failures in this copy (also on the base commit eeb8350a)

`expert.test.ts` (5 tests) and `expert-decides.test.ts` (the first, after its Why? part) see one extra turn ("Bring the plan card …", the card update after a prototype change) and fail the same way without this card; `explorations.test.ts` "people agree, choose, add pictures and remove their own" expects `X-6`, gets `X-7`. Under Noticed on the card.

## Refactor review

- Reviewed the ask gate (`expert-asks.ts`) through its callers (`talks.ts` act, `prototype-acts.ts` start, `hand-off-tool.ts`, `say`), `expert-explains.ts`, `expert-run.ts` (shared by the look, the ask and Why?, so the three no longer repeat how a read-only run starts) and the dashboard's `expert-question.tsx` / `expert-member.tsx`.
- Small change made: in `expert-asks.ts` one `isOpen` rule and one `said(talk)` list now serve `openQuestion`, `teamSaid` and `due` (they each had their own copy and a cast); three exports nothing else uses were made local. Same behaviour: the 9 ask tests, type check, lint and knip pass.
- No library covers this (a prompt, a gate and a chat message); nothing home-made that the platform or the kit's libraries table has.
- Later: the Expert's `look` in `expert.ts` and the ask both wait for a quiet chat in different ways (the look queues, the ask runs inside Doodle's tool call); if a third step is added, a shared "Expert's turns" queue would be worth it, not now.

## Result

Before Doodle draws, the Expert asks one question about how the change really happens in the team's business, or says nothing. It shows as the Expert's own chat message, with "I'm asking because the plan assumes …" and no buttons; the team answers by writing (or "skip") and Doodle draws with the answer. Why? now explains, with an example and the principle.

![The question, open](factory/runs/issue-692-question-open.png)
![A question answered, and the Expert's Why? explanation](factory/runs/issue-692-question-answered.png)
![The same question on a narrow screen](factory/runs/issue-692-question-narrow.png)

## Feature check

Checked in the running copy (demo project Acme) with the real Claude: Doodle and the Expert answered for real, nothing was mocked. Made in the demo project: explorations X-7 (an unstated "who"), X-8 (a look change), X-9 (a payment email, for "skip" and hand-off).

### What was built

Before Doodle draws, the Expert asks one question about how the change really happens in the team's business, or says nothing. It shows as the Expert's own chat message with "I'm asking because the plan assumes …", no buttons; the team answers by writing (or "skip") and Doodle draws with the answer. Before hand-off it asks once more when something important is still assumed. Why? explains, with an example and the principle, on a point and on a remark.

How to try it: Explorations → New exploration → write a change where the business has an unstated "who" or "how" (for example, "When an order is packed, the shopper should see Packed on their order page"). Answer the Expert's question in the chat. Press Why? on an Expert point (Ask the Expert to check the board).

### Proof

It works as intended: all 9 promises proven.

1. **Promise:** Before Doodle draws anything, the Expert asks the team one question about how the change really happens in their business, in the chat.
   - **Did:** New exploration X-7, wrote "When an order is packed, the shopper should see "Packed" on their order page, so they stop writing to us asking where it is."
   - **Saw:** Doodle read the code, then the Expert's message appeared: "Last time an order was packed, what did the person packing it do to record that: write it somewhere, tick something, or nothing?" The board held only the idea; nothing was drawn.
     ![The question](factory/runs/issue-692-check-who-asked.png)
   - **Verdict:** Proven: one question, about what really happened last time, before any drawing.

2. **Promise:** The question is one Expert chat message with the line "I'm asking because the plan assumes …", no Fix it / Keep it buttons, and says how to answer.
   - **Did:** Read the message in X-7 and X-9.
   - **Saw:** The message shows the question, "I'm asking because the plan assumes Something already records the moment an order is packed." and "Answer in the chat below, or write "skip"."; no buttons.
     ![The question](factory/runs/issue-692-check-who-asked.png)
   - **Verdict:** Proven.

3. **Promise:** While the question is open Doodle does not draw; when the team answers, Doodle draws and its options use the answer.
   - **Did:** In X-7 answered: "Nothing. Last week Paola packed three orders in the back room and just put the box on the shelf; we only know it is packed when someone walks over and looks."
   - **Saw:** Before the answer Doodle wrote it would wait (the board stayed empty). After it Doodle drew three ways that use the answer: "Paola taps … in the back room" (list with a button), "Paola scans it with her phone when the box is shut" (box label), and said "Since nothing records packing today, someone has to mark it."
     ![After the answer](factory/runs/issue-692-check-who-drawn.png)
   - **Verdict:** Proven.

4. **Promise:** Writing "skip" lets Doodle continue at once, and the question is not asked again.
   - **Did:** New exploration X-9 ("When a shopper's card payment fails, send them an email with a link to try again…"). The Expert asked "Last time a card payment failed, what happened to that shopper's order and basket: still saved, or gone?" Wrote "skip".
     ![asked](factory/runs/issue-692-check-skip-asked.png)
   - **Saw:** Doodle drew the journey and asked its own question about when the email goes out; the Expert did not ask again.
     ![drawn](factory/runs/issue-692-check-skip-drawn.png)
   - **Verdict:** Proven.

5. **Promise:** A trivial look change gets no question and goes straight to drawing.
   - **Did:** New exploration X-8: "Make the "Add to basket" button on the shop's product page green instead of blue."
   - **Saw:** Doodle went straight to a prototype ("Green basket button"). The chat holds no Expert question (the Expert only later offered a thought about the prototype, a point, not a question).
     ![no question](factory/runs/issue-692-check-look-no-question.png)
   - **Verdict:** Proven (one real run: the Expert said nothing here; one run does not prove it always will).

6. **Promise:** A reload keeps the question and its answer.
   - **Did:** Reloaded X-7 after answering.
   - **Saw:** The question and the answer are both still in the chat in order; the "Answer in the chat below" hint is gone.
     ![after reload](factory/runs/issue-692-check-who-reload.png)
   - **Verdict:** Proven.

7. **Promise:** Why? on an Expert point gives an explanation with an example, not the card's line again.
   - **Did:** In X-7 pressed "Ask the Expert to check the board", then Why? on its point ("The timeline adds a "Delivered" step, but nobody records delivery, and it isn't a real alternative."). The page showed "Expert is thinking…".
     ![thinking](factory/runs/issue-692-check-why-thinking.png)
   - **Saw:** A reply of three short paragraphs: why it matters here (Paola just shelves the box; delivery happens with a courier), "Imagine Mia's order o-102 is packed on Monday…", and the principle "A situation the plan doesn't cover" (Example Mapping).
     ![the explanation](factory/runs/issue-692-check-why-explained.png)
   - **Verdict:** Proven.

8. **Promise:** A remark (a point with no change) can be explained with Why? and answered by writing in the chat.
   - **Did:** In X-8 opened the Expert's thought on the prototype (a remark: only Leave it and Why?), pressed Why?, then wrote "Good point: the button is in our other shop, not this one. Please stop here."
   - **Saw:** Why? gave an explanation with "Imagine Mia opens the shop on her phone…" and the principle; Doodle heard the written reply, removed the prototype and said it stopped.
     ![remark answered](factory/runs/issue-692-check-remark-answered.png)
   - **Verdict:** Proven.

9. **Promise:** Before hand-off the Expert asks once more, only about what is still assumed.
   - **Did:** In X-9, after "skip", wrote "Right away is fine. Please hand this off to be built now."
   - **Saw:** Doodle held the hand-off and said "Before I hand off, I'm waiting for your answer to the Expert's question". The Expert asked: "When someone like Noah orders without an account, do you have any email address for them at checkout?" Answered "No. Guests like Noah only give a phone number…"; Doodle then asked what should happen to a guest's failed card. (It did not hand off after that; I did not ask it to again.)
     ![hand-off asked](factory/runs/issue-692-check-handoff-asked.png)
     ![after the answer](factory/runs/issue-692-check-handoff-after.png)
   - **Verdict:** Proven for the ask and the wait; "once only" is shown by the tests (`expert-asks.test.ts`), not by this run.

### Journeys

1. **A person wants the Expert to ask about their business before anything is drawn (X-7).** Steps: new exploration, wrote the idea, read the question, answered, reloaded. Happened: question before drawing, drawing with the answer, kept on reload. Console: no errors; every request 200.
2. **A person wants to skip the question (X-9).** Steps: wrote "skip". Happened: Doodle drew at once.
3. **A person wants a small look change drawn without questions (X-8).** Happened: straight to a prototype, no Expert question.
4. **A person wants to understand why the Expert said something (X-7, X-8).** Steps: Why? on a point and on a remark, then wrote back to the remark. Happened as in promises 7 and 8.
5. **A person wants to hand an exploration off (X-9).** Happened: held for one more question, then Doodle went on with the answer.
6. **The chat on a phone's width (390 px, X-7), in reach, not in the card.** The question and its answer read fine, no cut text.
   ![narrow](factory/runs/issue-692-check-narrow.png)
7. **The Explorations list, in reach, not in the card.** Opened after the three new explorations; shows them and the older ones as before, no errors.
   ![list](factory/runs/issue-692-check-list.png)

Not compared with main side by side: nothing in the diff changes a shared screen, only the chat's new message.

### Builder's doubts, settled

- The asking guide on situations it has not seen: tried with three real situations (a packed-order status, a failed-payment email, and the hand-off question), none of them the guide's own examples; each question was useful and about what really happens. Three runs are a spot check, not a measure.
- The card's Check with the real Expert and Doodle: done, see promises 1 to 5.
- Test run: `expert-asks.test.ts` and `conversation.test.ts` pass (15 of 15). `expert-decides.test.ts` first test fails with "It never got there" after its Why? part, as the builder said; the Why? part is proven live in promise 7. I did not re-run the base commit.
- The flaky `doodle-tools.test.ts` test, the base-commit failures and the server's 6 dependency-border violations touch no promise.

### Later

- The step list shows a refused draw as "Couldn't draw the sketch" (X-9) and a held hand-off as "Handed it off" with a tool icon (X-9): a person may read "Handed it off" as done, though Doodle's next line says it waits.
- The "assumes …" line starts with a capital after "assumes" ("assumes Something already records …"): the model's phrase is used as it comes.
- On a 390 px screen the board shows React Flow's "parent container needs a width and a height" warning (the board code is not in this diff).
- The Expert card on a point reads "Answered your question … You asked: Check the whole board" after "Ask the Expert to check the board": unchanged by this card.

### Next step

- **Answer:** Ready to merge
- **Say:** The Expert asked a useful question before the first drawing, Doodle waited for the answer and used it, "skip" and a small look change went straight on, and Why? gave a real explanation with an example. All of it was seen working with the real Expert and Doodle.
