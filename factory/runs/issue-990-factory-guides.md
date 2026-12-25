# #990 The factory guides instead of filling in forms

Card: https://github.com/danielplan/software-factory-core/issues/990

## Request

The factory is paperwork and stops too often. See the card: short pages for Bolt, one page per card, stuck only when a person is needed.

## Plan and checks

The agreed plan is on the card. Stages, in its order:

1. Folders `build` and `try-it`, the tools (`done`, `note`, `ask`, `wait_for`), the first message.
2. Try-out with the real AI on #962's code (`34c87cb0`).
3. The page per card and its ticks, Review, the opened card.
4. Trying again by itself, Paused, `ask` kinds, the bar and popup.
5. Head of Review, How it builds with what a step is made of.
6. Old guides, checks and words out; old cards; docs.

Checks: tests for the promises the factory keeps, for reading ticks and a question, for retries and their limits; screens at 1440, 1280 and phone width in three languages.

## Status

in progress

- Stage 1: done. `skill-folder.ts`, `builder/{page,ask,page-file,step-tools,wait-for,first-message}.ts`, folders `packages/skills/{build,try-it}`.
- Stage 2: done (see Result).
- Stage 3 and 4, server side: next. Switch `build-line.ts`, `build-agent.ts`, `try-step.ts`, `proven-step.ts`, `hand-over.ts` to the step tools and the page.
- `wait_for` takes no command (a tool run by the factory would be outside what the session allows; the shell waits for commands).

## Result

Try-out, 25 December, three runs of an agent with only the new try-it pages, the card and #962 at `34c87cb0`:

- Not proven bypassed for a queued card: found in 3 of 3.
- Merge during a Resolve lost: 3 of 3.
- Stop on a card merging by itself: 2 of 3 (the third left it as an open line).
- All three ended `broken` with a page of 700 to 830 words. Good enough, pages unchanged.
- `build` on made-up cards: small in 25 s, middle in 63 s, first messages of 420 and 460 words (the old guides for Build and Try it are about 16,000). Not run side by side with the old way.

## Later
