# Doodle's question shows once, also after it did something first

Card [#669](https://github.com/danielplan/software-factory-core/issues/669).

## Plan

(The card's agreed plan.)

1. When a message ends with the same question as its answer box, the question shows only in the box; steps and other words stay.
2. Also when Doodle wrote something and repeated the question as its last paragraph: only that paragraph goes (changes #642's test).
3. Only the page changes, not what is kept.
4. Not: a last paragraph that is not the same question; the server, the voice call, `conversation.md`.

## Reach

- `withoutQuestion` (`said-pieces.ts`) is used only by `talk-messages.tsx` for a kobold message with an `answers` box.
- While Doodle writes (`talk.writing`), the server's `kept-steps.ts` already drops the words after a shown question (`after()` is empty once asked), so the live view has no repeat: nothing to change there.
- The voice call and `conversation.md` read the kept text, which is untouched.

## Decisions

- The last words after the last shown step are checked (hidden `ask` marks after them are skipped); the last paragraph (split on blank lines) must equal the question exactly, trimmed. A mark left in the text is never drawn.
- Docs: `features/exploration-questions.md`. No migration: nothing a company writes or runs changes.

## Checks

- `said-pieces.test.ts`: steps then question, the `ask` mark then question, words then question, steps+words+question, only the question, a different or alike last paragraph (stays), the question in an earlier paragraph (stays).
- Not run in a real Doodle: the browser flow needs the AI service's key, which a copy never gets.

## Refactor review

- Reviewed `withoutQuestion` and its local `rejoin` (`said-pieces.ts`) against the only caller (`talk-messages.tsx`), the server's `withWords`/`askWords` and the tests. No worthwhile change: one small function, no duplicated rule, no home-made code a library covers, file well under the size limits.
- Later: a question with a blank line inside it would not match as one last paragraph and would show twice; the box limits make that unlikely, so nothing was built for it.

## Result

Doodle's question now shows once in the chat, also when Doodle took steps or wrote words first: only the last paragraph that repeats the box's question is left out; steps and other words stay. Only the page changed (`said-pieces.ts`, `withoutQuestion`); the kept messages, the voice call and `conversation.md` are untouched.

**Try it:** open an exploration, ask Doodle to draw something and then ask you a question with a box. The question stands once, in the box, with "Drew a sketch" and "Wrote on the plan" above it.

### Proof

It works as intended: all 7 promises proven.

1. **Promise:** When a message ends with the same question as its answer box, the question shows only in the box; the steps stay.
   - **Did:** Asked the real Doodle (in the demo's exploration X-1) to draw something and then ask a question with a box. Turns that ended "draw, plan, ask" were kept as steps, then the question's words (`<!-- step: draw -->`, `<!-- step: plan -->`, `<!-- step: ask | … -->`, then "When should the reminder be sent?"), the exact form the card names.
   - **Saw:** "Drew a sketch", "Wrote on the plan", then the heading "When should the reminder be sent?" over the box, once: the text of the chat held the question once. Same for "Should the SMS name the shop?" (draw, ask).
     ![draw, plan, question once](factory/runs/issue-669-real-live.png)
     ![draw, ask, question once](factory/runs/issue-669-real-second-ask.png)
   - **Verdict:** Proven: the real kept form (steps, then the question's words) shows the question once and the steps stay.

2. **Promise:** When Doodle wrote something and then repeated the question as its last paragraph, only that paragraph goes.
   - **Did:** Put made-up kept messages in X-1's conversation (words then question; steps, words and question) and opened the exploration in the page.
   - **Mocked:** The messages are made-up kept text written into the demo's `conversation.md`; Doodle did not write them (real Doodle did not repeat the question after words in my runs). The page code that draws them is the real one.
   - **Saw:** "I drew the basket link." and "It counts the board as new." stay, with a step line above the second; the question appears once, as the box heading.
     ![made-up messages 1 to 5](factory/runs/issue-669-chat-top.png)
   - **Verdict:** Proven: the words stay, the repeated question is gone, the box asks it once.

3. **Promise:** Messages already kept read right too: only the page changes, not what is kept.
   - **Did:** Loaded the kept messages above and then reloaded the page. After each real run, read the kept `conversation.md` and the diff of the branch.
   - **Saw:** After a reload each question's text stands once in the chat (counted in the chat's text: 1 each). The kept files still hold the steps and the question's words; the diff touches only `said-pieces.ts`, its test and docs.
     ![after the reload](factory/runs/issue-669-real-reload.png)
   - **Verdict:** Proven.

4. **Promise:** A last paragraph that is not the same question stays, also when it is alike.
   - **Did:** Made-up message 5: words "I made the badge." then "Or which colour should the badge be?" with the box "Which colour for the badge?".
   - **Mocked:** As in promise 2, made-up kept text.
   - **Saw:** Both paragraphs stay and the box heading stands under them.
     ![alike paragraph stays](factory/runs/issue-669-explore-open.png)
   - **Verdict:** Proven: the alike paragraph is not removed.

5. **Promise:** An answered question folds as it does today.
   - **Did:** Clicked "Everyone" and "6 pm" on the real Doodle's boxes; also a made-up answered message.
   - **Saw:** The box folds to a quiet "Answered" under the steps, and the person's pick stands as their own message ("Who it's for: Everyone", "Send time: 6 pm").
     ![folded](factory/runs/issue-669-real-answered.png)
   - **Verdict:** Proven.

6. **Promise:** With a real Doodle that draws first and then asks, the question stands once while it writes, when it is done, and after a reload.
   - **Did:** Sent three real messages asking Doodle to draw and then ask; recorded the chat's text on every change while Doodle wrote the last one; reloaded after another.
   - **Saw:** While it wrote ("Drew a sketch … Looking around the product") the question appeared 0 times, when done 1 time (the box heading), and after a reload 1 time.
     ![while writing](factory/runs/issue-669-real-writing.png)
     ![after the reload](factory/runs/issue-669-real-reload.png)
   - **Verdict:** Proven.

7. **Promise:** Nothing changes in what the server keeps, in the voice call or in `conversation.md`.
   - **Did:** Read `git diff main...HEAD` and the kept `conversation.md` after the real runs.
   - **Saw:** Only the dashboard's `said-pieces.ts`, its test, a docs page and the run file changed; `conversation.md` holds the steps and the question's words as before.
   - **Verdict:** Proven: no server or voice file changed.

### Settled builder's doubts

- Real Doodle in the page: tried, see promises 1 and 6.
- Answered question folded: clicked through, promise 5.

### Journeys

1. **A person wants to answer Doodle's question after it drew.** Steps: open X-1, ask Doodle to draw and then ask, read the box, pick an answer. Happened: the question stood once; picking folded it to "Answered". No console errors or warnings; all `/api` requests 200.
2. **A person wants to read an older conversation.** Steps: open X-1 with five kept messages in the shapes of the card, reload. Happened: the same each time (see promises 2 to 4).
3. **Reach (the Home/other chats):** `withoutQuestion` has a single caller (`talk-messages.tsx`), so no other screen was in reach.

### Later

- After an answered box folds, the question's words are gone from the chat (the fold says only "Answered"); this was already so for a turn of only a question, and now holds for a turn with steps too. The person's pick stands as their own message, so the chat still reads. Not a promise of this card.
- In the first real turn (draw, then ask) the box did not show under that message; it appeared only once the next turn was kept (the first message held the `ask` step but no `ask` mark and no words). Seen once, in the server's keeping of the question, nothing this card changed; it deserves its own card.
