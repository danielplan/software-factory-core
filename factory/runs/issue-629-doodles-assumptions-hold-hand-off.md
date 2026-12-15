# Card #629: Doodle's assumptions block hand-off until the team confirms them

Card: https://github.com/danielplan/software-factory-core/issues/629

## Plan and checks

1. Core `kobble/plan.ts`: a plan line may carry `handedOver` (the team said
   "you decide"). A line neither agreed nor handed over is Doodle's idea.
2. `explorations/card.ts`: `doodlesIdeas` (all four parts, testing too) and
   `ideasHeldBack` ("I assumed N things; let's go through them"); the card
   Doodle reads marks each line (agreed, left to you by the team, DOODLE'S
   IDEA) and lists the unconfirmed ones. `writeLines` keeps `handedOver`
   until the team agrees.
3. `plan` tool: `youDecide` input (their words as why).
4. Held in code: `Asking.ask` (kind `ready`) and `handingOff` (Doodle's
   `hand_off`) refuse while there are such lines.
5. Guides: the coach no longer has Doodle "decide the obvious ones and write
   them on the plan"; the journeys guide's readiness check goes through the
   lines one at a time (Yes, Change, "you decide").
6. Page: a line that is Doodle's idea is tagged in amber, a handed-over line
   says so, the Plan button counts them, testing's lines can be answered too.
7. Docs: decision 0094, `explorations.md`, `what-you-will-get.md`.

Checks: `plan-card.test.ts` (lines, count, what Doodle reads, Yes and "you
decide" clear it), `doodle-tools.test.ts` (ready and hand_off refused with the
message, then allowed once answered; a handed-over line never blocks),
`exploration-guide.test.ts` (guide wording), dashboard `doodles-ideas.test.ts`
(the count, words in en/it/de). Not checked by a test: how well Doodle goes
through the lines in a real conversation, and how the amber tag and count look
(no screenshot taken: no addresses for the copy's page were in the session).

## Reach

- Everything that reads the plan card: Doodle's turn prompt, the Expert's
  (`cardText`), the spec at hand-off (`cardSpec`, unchanged: unagreed lines
  still read _Proposed_).
- The routes for scripts (`explorations/hand-off`), the owner's assistant
  (`card agree`) and split hand-offs are not held: only Doodle's `ready` card
  and `hand_off` are.
- Plans made before: unagreed lines have no `handedOver`, so they show as
  Doodle's idea and are gone through once. No migration (nothing a company
  writes by hand).
- The Hand off button is already a turn for Doodle, so it opens no summary
  while lines are unconfirmed; no change to its code.

## Decisions

- Testing lines count: the card names them, and the page now lets the team
  answer them.
- No "You decide" button on the page: it is said in the chat, as the card asks.
- Questioned lines still do not hold the hand-off (unchanged).

## Noticed

- `packages/server/test/explorations.test.ts` "people agree, choose, add
  pictures and remove their own" fails on main too (`X-7` instead of `X-6`).
- `hand-off-check.test.ts` is flaky when run in one process with many other
  test files (passes alone).

## Refactor

Reviewed the diff against its callers (Doodle's `plan`, `ask` and `hand_off`
tools, the page's plan lines and Plan button). One change: the rule "not
agreed and not handed over" was written twice (server `card.ts`, page
`doodles-ideas.ts`); it is now core's `isDoodlesIdea` (`kobble/plan.ts`),
used by both, so the two cannot drift. The long header comment of `card.ts`
was rewrapped. Nothing else worth changing: the hold sits at the two places
Doodle can reach the summary and the hand-off, and the scripts' route is
left alone on purpose (see Reach).
