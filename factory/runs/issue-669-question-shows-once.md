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
