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
