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

## Result

### What was built

A plan line that the team neither agreed nor handed over ("you decide") is
Doodle's idea. While there are any, Doodle's `ready` summary and `hand_off`
are refused with "I assumed N things; let's go through them". The page tags
such lines amber ("Doodle's idea"), says "Left to Doodle" on handed-over lines
and counts the open ones on the Plan button.

### How to try it

Open Explorations > Board gallery (X-6): the Plan button shows an amber 3.
Open Plan: three lines carry "Doodle's idea" (two in Product, one in UI/UX).
Click a line and press Fine: its tag goes and the count drops to 2.

### Journeys

1. **A person wants to see what Doodle assumed before hand-off.** Steps: open
   Explorations, open X-6, look at the Plan button, open Plan, scroll through
   the parts. Happened: the button shows 3 with the tooltip "3 ideas of
   Doodle's to go through"; the same 3 lines carry the amber tag; agreed lines
   have none. No console errors from this card.
   ![the board with the count](factory/runs/issue-629-x6-page.png)
   ![the plan with tagged lines](factory/runs/issue-629-x6-plan.png)
   ![a tagged UI/UX line](factory/runs/issue-629-x6-plan-uiux.png)
2. **A person wants to answer one of Doodle's ideas.** Steps: in Plan click the
   UI/UX idea, press Fine. Happened: the card POST answered 200, the tag
   went, the count and tooltip became 2 ("2 ideas of Doodle's to go through").
   ![the opened line with Fine, Change, Ask Doodle](factory/runs/issue-629-x6-line-open.png)
3. **A person wants to come back later.** Steps: reload X-6, then at a phone's
   width (390). Happened: the count stays 2; the Plan button, the count and
   Hand off fit without overlap.
   ![phone width](factory/runs/issue-629-x6-phone.png)
4. **A person wants a plan with nothing to confirm to hand off as before.**
   Steps: open X-1 (no plan lines), look at Plan, press Hand off B. Happened:
   no count on the button; Hand off sent "Hand it off. Check the plan first."
   to Doodle as a turn and opened no summary by itself (Doodle's answer
   needs a live AI, see below).
   ![no count](factory/runs/issue-629-x1-no-count.png)
   ![after Hand off](factory/runs/issue-629-x1-hand-off-click.png)

In reach, not in the card: the Plan view's other lines (agreed, questioned)
and the testing part; the plan's lines for agreed parts show no tag. Not
compared with main side by side (no picture of main), judged by the diff: only
unagreed lines changed look.

### Feature check limited

Needs a live Doodle (an AI service) and the copy has no stand-in. Not tried:

- Doodle going through the assumed lines one at a time after Hand off: in a
  real exploration whose plan has unanswered lines (like X-36), press Hand off
  and see that Doodle asks about them one by one, with its pick, and no
  summary opens.
- A "you decide" answer in chat: tell Doodle "you decide" about one line and
  see it say "Left to Doodle" on the plan, and not block the hand-off.
- A fully answered plan handing off as today.

Covered by tests (all pass): `plan-card.test.ts`, `doodle-tools.test.ts`,
`doodle-assumptions.test.ts`, `ready-journeys.test.ts`, `doodles-ideas.test.ts`,
`hand-off-press.test.ts` (26 tests).

### Fixed while checking

- `card.ts`: the header comment had one over-long line; rewrapped.

### Later

- Console shows "<button> cannot be a descendant of <button>" in Sprocket's
  dock (the "Meet Sprocket" face inside the Ask button); not from this card.
- The Hand off button stays enabled on a plan with unconfirmed lines (it works
  as a turn for Doodle, as the card asked); a hint on the button could say
  "N ideas to go through". Not asked, left to the team.

Knowledge base: lessons in docs/reference/lessons/doodles-plan-lines.md; decision 0094 and the two feature pages were written in the build.
