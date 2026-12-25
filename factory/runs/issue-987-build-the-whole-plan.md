# Bolt builds the whole plan in one go, with at most five sessions

Card [#987](https://github.com/danielplan/software-factory-core/issues/987).
The card's agreed plan (agreed by danielplan, 2026-12-25) is the plan.

## First look

The problem is there: `CONTINUE_SESSIONS` is 3 (`builder/sessions.ts`), every
session gets the whole build prompt (`builder/implement-sessions.ts`), and
`board.md` tells Bolt to end when its context gets heavy. No step is left to
the owner.

## Plan and checks

1. Tests first: five sessions, the stop after the fifth, the short message
   in the same conversation (`packages/server/test/builder.test.ts`).
2. `sessions.ts`, `prompts.ts`, `implement-sessions.ts`, `endings.ts`.
3. Words: `board.md`, `flow-steps.ts`, `card-view.ts`, the pages in English,
   Italian and German, the feature pages, decision 0008.
4. One run with the real AI on a made-up card with five small steps.

## Reach

- Readers of `CONTINUE_SESSIONS`: the stop's comment, the progress note
  ("Session n of N done"), the page's step counter (`jobs.ts`, `onSession`).
- Words saying three: `flow-steps.ts` (Factory page, step "Build"),
  `builder.json` in en, it, de (paused card), `card-view.ts` (comment),
  `stuck-cards.md`, `build-line.md`, `board.md`, decision 0008.
- `.claude/skills` and `.agents/skills` here are written by the upgrade:
  left alone.

## Decisions while building

- A Build that the feature check sends back starts again with the whole
  prompt (it carries the change list); the short message is for the sessions
  in a row after a `continue`.

## Built and checked

- Five sessions in a row (`CONTINUE_SESSIONS`), the later ones a short message
  (`goOnPrompt`) in the same conversation; guide, step text, words in three
  languages, feature pages, decision 0008.
- Tests: `packages/server/test/builder-sessions.test.ts` (four `continue` then
  `done`; five then stop, and Continue starts with the whole prompt; two
  without a commit). Type check and lint pass.
- Real AI, made-up card #913 with five small steps in the copy's demo project:
  **one session**, all five steps built, one commit each, Build took 37 s.
  Too small a card to show how a long one goes: that is only seen on real cards.
- On screen: the Build step says "Up to 5 sessions"; the paused card (#56)
  says five in English, Italian and German.

## Fixed while checking

- The page's session counter (`card-view.ts`, `SESSIONS`) still said 3: a
  card in its 4th or 5th session read "session 3 of 3". Now 5, with its test.
- `stuck-cards.md` claimed five sessions were seen with the real Claude; they
  were not.

## Feature check

### Journeys

In the copy's demo project, real AI. Bolt is switched off again.

1. **Seven small steps** (made-up card #914): built in one session, one commit
   each, and on to Review.
2. **A card that ends early twice** (#913, asked to finish `continue` after
   each file): three sessions, no question to the owner; "Session 1 of 5
   done", "Session 2 of 5 done". Sessions 2 and 3 are in the same Claude
   transcript as session 1 and got the short "Go on" message.
   ![live](issue-987-check-session-2.png)
3. **Session 5 on screen**: made-up notes on #47 (this made Bolt take the card;
   paused with its Pause button). "Building, session 5 of 5".
   ![five of five](issue-987-check-session-5-of-5.png)
4. **Paused card #56** in English, Italian, German says five; the Build step
   says "Up to 5 sessions". No console errors.

Not run: a build long enough to fill the context; Codex (not installed here).
