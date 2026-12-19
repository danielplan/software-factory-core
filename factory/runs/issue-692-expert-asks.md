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
- **Rights and model**: the ask reads only (`Read`, `Grep`, `Glob`, no web, no shell): it looks in `docs/`. It shares the explorer's model selection with the Expert's checks and explanations. The usage log's `expert-asked.model` records that selection or `default` when the provider chooses. Four minutes at most.
- **Why?**: one turn, no tools (it answers from the point and the chat), the whole Expert guide (`expert-answer.md`, "When they press Why?"), six lines at most: a longer answer is asked again once, then cut. When the turn fails, the point's own `why` line is the reply, as before.
- **A remark**: Why? explains the worry; the team writes back in the chat like any words (Doodle hears them). No separate answer box.
- **"Jumps in" off**: the Expert asks nothing by itself (it only answers `@Expert`), like its checks.
- **Guides**: `expert.md` got a one-line pointer and gave back as many words elsewhere (it is over the size limit and may not grow).

## Checks

- `core/test/conversation.test.ts`: the question is kept and read back; one that does not read leaves the words.
- `server/test/expert-asks.test.ts` (new): the answer is read and a part too long or a prototype letter is sent back; the guide carries the wording rules; a question before the first choice (its turn: read-only, only `Read/Grep/Glob`, idea in its prompt), Doodle refused and nothing drawn, the team's words answer it, Doodle hears it and draws; nothing to ask goes straight to drawing and asks once only; a second try while open is refused; "jumps in" off asks nothing; a board past its first drawing asks nothing; a first prototype waits too, and hand-off asks once more and not again; the usage log keeps the question.
- `server/test/expert-decides.test.ts`: Why? explains (a turn with no tools, not the point's line); falls back to the line when the turn fails.
- The situations the asking guide was tried on are not in the repository (the card's trial used frozen situations): nothing here replays them.

## Verification after merging main

Main's Expert tests are preserved. The retry test checks the session explicitly, and the Why? journey accounts for the plan-card update. All 60 targeted tests passed across the run and an isolated rerun of two prototype tests after transport errors. Type, changed-test lint, formatting and docs checks passed. Repository-wide lint flags two errors in `copy-servers.test.ts`, which is identical to main.

## Refactor review

- Reviewed the ask gate (`expert-asks.ts`) through its callers (`talks.ts` act, `prototype-acts.ts` start, `hand-off-tool.ts`, `say`), `expert-explains.ts`, `expert-run.ts` (shared by the look, the ask and Why?, so the three no longer repeat how a read-only run starts) and the dashboard's `expert-question.tsx` / `expert-member.tsx`.
- Small change made: in `expert-asks.ts` one `isOpen` rule and one `said(talk)` list now serve `openQuestion`, `teamSaid` and `due` (they each had their own copy and a cast); three exports nothing else uses were made local. Same behaviour: the 9 ask tests, type check, lint and knip pass.
- No library covers this (a prompt, a gate and a chat message); nothing home-made that the platform or the kit's libraries table has.
- After main moved the board's tools into `talk-tools-of.ts`, the ask gate (`beforeDrawing`) and the hand-off gate were carried into it (one place for both); `talks.ts` is 343 lines. Reviewed again: lint, knip and type check pass; nothing more to change.
- On the merged branch, checked the drawing, prototype, hand-off and chat reply paths and the dashboard's question rendering. The gate now takes its timing type from the stored question, and the Why? formatting helpers are local. All 18 focused tests and lint on the changed files pass.
- Later: the Expert's `look` in `expert.ts` and the ask both wait for a quiet chat in different ways (the look queues, the ask runs inside Doodle's tool call); if a third step is added, a shared "Expert's turns" queue would be worth it, not now.

## Result

Before Doodle draws, the Expert asks one question about how the change really happens in the team's business, or says nothing. It shows as the Expert's own chat message, with "I'm asking because the plan assumes …" and no buttons; the team answers by writing (or "skip") and Doodle draws with the answer. Why? now explains, with an example and the principle.

![The question, open](factory/runs/issue-692-question-open.png)
![A question answered, and the Expert's Why? explanation](factory/runs/issue-692-question-answered.png)
![The same question on a narrow screen](factory/runs/issue-692-question-narrow.png)

## Feature check

Checked by a second checker in the running copy (demo project Acme) with the real Claude: Doodle and the Expert answered for real, nothing was mocked or stood in. The owner accepted that the older "not proven" points (no AI key in a build copy) need no more; here the copy reached the real AI, so they were tried anyway. Made in the demo project: explorations X-7 (a return and refund: an unstated "who"), X-8 (a larger text: a look change), X-9 (a delivery text, for "skip", a remark and hand-off; it was handed off at the end, which made one card in the demo's own board, nothing outside the demo).

### What was built

Before Doodle draws, the Expert asks one question about how the change really happens in the team's business, or says nothing. It shows as the Expert's own chat message with "I'm asking because the plan assumes …", no buttons; the team answers by writing (or "skip") and Doodle draws with the answer. Before hand-off it asks once more when something important is still assumed. Why? explains, with an example and the principle, on a point and on a remark.

How to try it: Explorations → New exploration → write a change where the business has an unstated "who" or "how" (for example, "Let a shopper send back an item within 14 days and get their money back."). Answer the Expert's question in the chat. Press Why? on an Expert point (Ask the Expert to check the board).

### Proof

It works as intended: all 9 promises proven.

1. **Promise:** Before Doodle draws anything, the Expert asks the team one question about how the change really happens in their business, in the chat.
   - **Did:** New exploration X-7, wrote "Let a shopper send back an item within 14 days and get their money back."
   - **Saw:** The board held only "Your idea"; Doodle wrote "I'm holding the drawings until you answer the Expert's question", and the Expert asked: "The last time something came back, did the money go back once the parcel arrived and was checked, or as soon as they asked?" In X-9 ("Text the shopper when their parcel is out for delivery …") it asked "Last time a parcel went out for delivery, how did the shop find out it had left, and who told them?"
     ![X-7 question](factory/runs/issue-692-recheck-who-asked.png)
     ![X-9 question](factory/runs/issue-692-recheck-skip-asked.png)
   - **Verdict:** Proven: one question each, about what really happened last time, before any drawing.

2. **Promise:** The question is one Expert chat message with the line "I'm asking because the plan assumes …", no Fix it / Keep it buttons, and says how to answer.
   - **Did:** Read the message in X-7 and X-9.
   - **Saw:** The message shows the question, "I'm asking because the plan assumes Someone at the shop receives and checks the parcel before the money goes back." and "Answer in the chat below, or write "skip"."; no buttons.
     ![X-7 question](factory/runs/issue-692-recheck-who-asked.png)
   - **Verdict:** Proven.

3. **Promise:** While the question is open Doodle does not draw; when the team answers, Doodle draws and its options use the answer.
   - **Did:** In X-7 answered: "Last week Tom's trainers came back in a bag by post. Lena opened it at the back desk and refunded him the same day, before anyone checked the shoes were unworn."
   - **Saw:** Before the answer the board stayed empty. After it Doodle wrote "Thanks, Lena's way is refund on arrival, with no condition check. I drew it as way A. Way B adds a check step at the desk." and drew two ways with a "Shop desk: Mark received" step and "Refunded same day".
     ![after the answer](factory/runs/issue-692-recheck-who-drawn.png)
   - **Verdict:** Proven.

4. **Promise:** Writing "skip" lets Doodle continue at once, and the question is not asked again.
   - **Did:** In X-9 wrote "skip" under the Expert's question.
   - **Saw:** Doodle drew the whole journey straight away (four steps, who marks "out for delivery" as its open choice); the Expert did not ask again.
     ![drawn after skip](factory/runs/issue-692-recheck-skip-drawn.png)
   - **Verdict:** Proven.

5. **Promise:** A trivial look change gets no question and goes straight to drawing.
   - **Did:** New exploration X-8: "Make the small grey text in the shop's footer a little larger so it is easier to read."
   - **Saw:** Doodle found the shop has no footer and asked its own question (which text), I picked "Item card descriptions", and it built a prototype "Larger card description". The chat holds no Expert question (the Expert only spoke later, when I asked it for its opinion).
     ![no Expert question](factory/runs/issue-692-recheck-look-no-question.png)
     ![prototype drawn](factory/runs/issue-692-recheck-look-drawn.png)
   - **Verdict:** Proven (one real run: the Expert said nothing here; one run does not prove it always will).

6. **Promise:** A reload keeps the question and its answer.
   - **Did:** Reloaded X-7 after answering.
   - **Saw:** The question, its "I'm asking because …" line and the answer are all still in the chat, in order; the "Answer in the chat below" hint is gone.
     ![after reload](factory/runs/issue-692-recheck-who-reload.png)
   - **Verdict:** Proven.

7. **Promise:** Why? on an Expert point gives an explanation with an example, not the card's line again.
   - **Did:** In X-7 pressed "Ask the Expert to check the board", opened its point ("Your plan already says refund on arrival with no check, yet the check-first way is still shown as open."), pressed Why?. The page showed "Expert is thinking…".
     ![thinking](factory/runs/issue-692-recheck-why-thinking.png)
   - **Saw:** Four short paragraphs: why it matters here ("Whoever builds this has to guess which of the two you mean."), "Imagine Tom's trainers come back scuffed. Under your plan, Lena refunds him that same day. Under the drawing with the check, she would hold the money …", what to do, and the principle ("Business Rules Manifesto: rules that contradict each other must be settled so that only one holds.").
     ![the explanation](factory/runs/issue-692-recheck-why-explained.png)
   - **Verdict:** Proven.

8. **Promise:** A remark (a point with no change) can be explained with Why? and answered by writing in the chat.
   - **Did:** In X-9 wrote "@Expert Is it normal for shops to text customers on delivery day? Just your view, I don't want anything changed on the board." The Expert's reply had only Leave it and Why? (a suggestion, no change). Pressed Why?, then wrote "Good point on the consent tick: we'll show it unticked at checkout. Please note that on the drawing."
   - **Saw:** Why? gave "Why it matters for you: …", "Imagine: Mia reaches checkout and sees "Text me on delivery day", unticked …" and "The principle: Consent before messaging …". Doodle heard the written reply, drew the tick into the first step ("Text me on delivery day (unticked by default)") and wrote on the plan.
     ![the remark](factory/runs/issue-692-recheck-remark-open.png)
     ![after the reply](factory/runs/issue-692-recheck-remark-answered.png)
   - **Verdict:** Proven.

9. **Promise:** Before hand-off the Expert asks once more, only about what is still assumed, and not again after.
   - **Did:** In X-9, after the drawing and Doodle's own questions, pressed Hand off in Doodle's summary.
   - **Saw:** Doodle held it: "I haven't handed it off yet. The Expert asked a question first: when a courier collected parcels last time, did customers get theirs that same day or later?" The Expert's message: "Last time a courier collected parcels from you, did the customers get theirs that same day, or a day or more later?" with "I'm asking because the plan assumes The courier delivers on the day they collect, so a text saying "out for delivery today" is true." I answered ("the next morning … Now hand it off."); Doodle handed it off with no second question.
     ![hand-off asked](factory/runs/issue-692-recheck-handoff-asked.png)
     ![handed off after the answer](factory/runs/issue-692-recheck-handoff-after.png)
   - **Verdict:** Proven: one question before hand-off, none the second time.

### Journeys

1. **A person wants the Expert to ask about their business before anything is drawn (X-7).** Steps: new exploration, wrote the idea, read the question, answered, reloaded. Happened: question before drawing, drawing with the answer, kept on reload. Console: no errors; every request answered 200.
2. **A person wants to skip the question (X-9).** Wrote "skip". Doodle drew at once.
3. **A person wants a small look change drawn without questions (X-8).** Straight to a prototype, no Expert question.
4. **A person wants to understand why the Expert said something (X-7 a point, X-9 a remark).** Why? on each, then wrote back to the remark. As in promises 7 and 8.
5. **A person wants to hand an exploration off (X-9).** Held for one more question, then handed off after the answer.
6. **The chat on a phone's width (390 px, X-7), in reach, not in the card.** The question and its answer read fine, no cut text.
   ![narrow](factory/runs/issue-692-recheck-narrow.png)
7. **The Explorations list after the new explorations, in reach, not in the card.** Opens and lists the explorations as before; no errors.
   ![list](factory/runs/issue-692-recheck-list.png)

Not compared with main side by side: nothing in the diff changes a shared screen, only the chat's new message. After every action the console had no errors; its only warnings are React Flow's "parent container needs a width and a height" on a 390 px screen (the board's code is not in this diff).

### Builder's doubts, settled

- The asking guide on situations it has not seen: tried here with three new real situations (a return and refund, a delivery text, a courier's same-day delivery at hand-off): none is a situation of the guide or of the card; each question was about what really happens and one the plan was silent about. Three runs are a spot check, not a measure.
- The Check with the real Expert and Doodle: done, promises 1 to 5 and 9.
- Tests: `conversation.test.ts` and `expert-asks.test.ts` pass (15 of 15). The base-commit failures the builder named (`expert.test.ts`, the first test of `expert-decides.test.ts`, `explorations.test.ts`) touch no promise here; I did not re-run them.

### Later

- The decisions index and the core's public export index are candidates to split if they keep causing merge conflicts.
- The step list names a held hand-off "Handed it off" with a tool icon (X-9), though Doodle's next line says it waits: a person may read it as done.
- The "assumes …" line begins with a capital after "assumes" ("assumes Someone at the shop …"): the model's phrase is used as it comes.
- The Expert's point in X-7 ("the check-first way is still shown as open") reads a little odd right after the team's own answer to the question; the Expert's checking guide is unchanged by this card.
- On a 390 px screen the board shows React Flow's "parent container needs a width and a height" warning (not in this diff).

### Try it

- **Open:** /explore
- **Set up:** an exploration with the idea "Let a shopper send back an item within 14 days and get their money back."

### Next step

- **Answer:** Ready to merge
- **Say:** The Expert asked a useful question before the first drawing, Doodle waited for the answer and drew with it, "skip" and a small look change went straight on, Why? explained with an example on a point and on a remark, and hand-off was held once for one more question. All of it was seen working with the real Expert and Doodle.

## Independent check after merging main

The factory's isolated Acme copy ran the real Expert and Doodle. New explorations were X-7 (missing items), X-8 (a reused draft containing two ideas, excluded from the proof), X-9 (larger heading), and X-10 (moving a paid pickup). The board is local to the demo.

### Proof

It works as intended: all 9 promises proven.

1. **Promise:** The Expert asks one question about a real business event before the first drawing.
   - **Did:** Asked Doodle to sketch two ways for shoppers to report a missing item in X-7. In X-10 asked for a sketch of moving a paid pickup.
   - **Saw:** X-7 asked “The last time a shopper was missing something from an order, how did you hear about it, and what did your side do next?” X-10 asked “Think of the last paid pickup that needed another day: when did the shop find out, and how?” Each board held only the idea when the question arrived. [Missing item](issue-692-independent-missing-asked.png) · [Pickup](issue-692-independent-pickup-asked.png)
   - **Verdict:** Proven.
2. **Promise:** The question shows the Expert's assumption and how to reply, with no point buttons.
   - **Did:** Read the open messages in both explorations.
   - **Saw:** Each card named the Expert, included “I'm asking because the plan assumes” and “Answer in the chat below, or write "skip".” The missing-item assumption was that someone receives, checks and resolves the report. [Question](issue-692-independent-missing-asked.png)
   - **Verdict:** Proven.
3. **Promise:** Doodle waits for an answer and uses it in the first drawings.
   - **Did:** In X-7 replied that Tess takes the call at the till and only the warehouse lead can check the packing photo and decide.
   - **Saw:** Doodle first said it would wait. After the reply it drew “Shopper calls, Tess logs it”, with “Warehouse lead checks and decides”. [Before](issue-692-independent-missing-asked.png) · [After](issue-692-independent-missing-drawn.png)
   - **Verdict:** Proven.
4. **Promise:** Writing “skip” resumes drawing without repeating the question.
   - **Did:** Wrote “skip” in X-10.
   - **Saw:** Doodle resumed immediately and drew two ways, saying “Mia tells the worker, who moves it, or Mia asks in the Shop and the worker approves.” The Expert's first question stayed closed. [Before](issue-692-independent-pickup-asked.png) · [After](issue-692-independent-pickup-drawn.png)
   - **Verdict:** Proven.
5. **Promise:** A small visual change goes straight to drawing when there is no important assumption.
   - **Did:** Asked for a slightly larger shop heading in X-9.
   - **Saw:** Doodle drew “Heading, today and larger” with a 32 px original and a 38 px proposal. The complete exchange up to the drawing held no Expert question. [Heading comparison](issue-692-independent-look-drawn.png)
   - **Verdict:** Proven.
6. **Promise:** Reopening keeps the question and its answer.
   - **Did:** Reopened X-7 after Doodle drew the first two ways.
   - **Saw:** The question, assumption and answer stayed in the chat. The reply hint was gone. [Reopened](issue-692-independent-missing-reopened.png)
   - **Verdict:** Proven.
7. **Promise:** Why? on a point gives a short explanation, worked example and named principle.
   - **Did:** Clicked Ask the Expert to check the board in X-7, expanded its point about online reporting and pressed Why?.
   - **Saw:** “Expert is thinking…” preceded five short paragraphs. The example compared “3 missing items a week at 5 minutes per call” with 30 a week, and named “Everything is a trade-off”. [Point](issue-692-independent-point-open.png) · [Thinking](issue-692-independent-point-thinking.png) · [Explanation](issue-692-independent-point-explained.png)
   - **Verdict:** Proven.
8. **Promise:** Why? also explains a remark, and the team can write back.
   - **Did:** Asked the Expert for a view on telling shoppers how long the warehouse check will take, with no board change. Pressed Why? on its remark and wrote back asking Doodle to show a callback by 2 pm.
   - **Saw:** The remark had Leave it and Why?. The explanation imagined Mia reporting a missing loaf at 11:00 and getting an answer by 2 pm, and named “uncertain waits feel longer”. Doodle added the callback promise to the phone sketch. [Remark](issue-692-independent-remark-open.png) · [Explanation](issue-692-independent-remark-explained.png) · [Reply and updated sketch](issue-692-independent-remark-answered.png)
   - **Verdict:** Proven.
9. **Promise:** Doodle's hand-off asks once about an important remaining assumption and proceeds after the answer. A settled change goes straight through.
   - **Did:** Asked Doodle to hand off X-10 after choosing the phone route and agreeing to include the daily list. Answered the Expert with the 8 am packing rule and asked Doodle to finish. In X-9 confirmed the heading sizes and asked for hand-off.
   - **Saw:** X-10 held with “No card yet” and asked “For a Monday pickup, when does someone first bake, order in or set aside what's in it?” After the answer, the sketch included “Tell the packing lead to relabel the bag” for changes after 8 am, and the exploration showed “Handed off as #909” with no further question. X-9 showed “Handed off as #908” with no Expert question. [Held](issue-692-independent-handoff-asked.png) · [Pickup handed off](issue-692-independent-handoff-pickup-909.png) · [Heading handed off](issue-692-independent-handoff-heading-908.png)
   - **Verdict:** Proven.

### Journeys

- **Missing items (X-7):** Explorations → New exploration → request two sketches → answer as Tess's team → reopen → ask the Expert to check the board → Why? on its point → ask for an opinion → Why? on its remark → reply and read the updated sketch.
- **Bigger heading (X-9):** New exploration → ask for a larger shop heading → compare the original and new sizes → confirm the sizes in chat → ask Doodle to hand it off.
- **Move a pickup (X-10):** New exploration → ask for a sketch → skip → choose the phone flow and confirm the worker's pickup list → ask Doodle to hand off → answer the packing question → read the updated sketch and completed hand-off.
- The Explorations list opened throughout, including its handed-off section after the two cards were created in the demo's local board. There were no browser console errors or failed requests in the check. [Explorations](issue-692-independent-list.png) · [Handed-off section](issue-692-independent-handoff-complete.png)
- All 18 focused tests passed, including question persistence, once-only gating, the model log event, and Why? fallback. Type checking and the branch whitespace check passed. The asking guide uses generic instructions. The checking guide adds a pointer and trims nearby wording to make room.

### Later

- The activity list said “Handed it off” during the Expert's hold, above the accurate chat message “No card yet”. Reopening while the confirmed hand-off was still running also briefly showed “The last hand-off did not finish”; completion cleared it and the exploration showed card #909.
- A quickly created second exploration reused the first still-unnamed draft. X-8 contained two ideas, so the appearance-only and skip checks ran on separate fresh explorations.
- The assumption line can begin with a capital in the middle of the sentence, as in “the plan assumes Someone”. The question and reply instructions remained readable.

### Try it

- **Open:** /explore
- **Set up:** an exploration with the idea "Let shoppers report a missing item from their order."

### Next step

- **Answer:** Ready to merge
- **Say:** The real Expert asked before Doodle drew and held a pickup change once at hand-off. Doodle used the answers, the small heading change went straight through, and Why? explained both a point and a remark with examples.
