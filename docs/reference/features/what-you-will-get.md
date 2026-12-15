# What you'll get

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does Doodle show before a hand-off, and what holds the hand-off?

## What it does

Before a hand-off Doodle first runs a **readiness check** on the plan: every
journey step is covered in UI/UX and in Tech, every Tech line names a real
tool, and no Expert point is open. A gap is asked in the chat, and only a plan
that passes gets what follows. How it walks a feature's journeys, digs at each
step and plans an Install offer for a missing tool is in
[decision 0093](../../decisions/0093-doodle-walks-the-journeys-and-checks-before-hand-off.md)
(a guide, no code; tried by hand, not by a test).

Then Doodle shows one card in the chat, the question box's
**ready** kind
([decision 0077](../../decisions/0077-doodle-decides-the-rest-and-draws-in-html.md)):

- two to four lines of what the person will see and be able to do when it is
  done, in the product's own words (not the plan);
- **Hand off**, which says yes and Doodle hands it off, and **Change
  something**, which puts the cursor in the chat.

What the team did not decide, Doodle decided and wrote on the plan as
_proposed_; it is not asked again. Nothing about code structure, naming,
tests or internals is ever asked.

## The rules

- **The hold:** a hand-off is refused only while a choice is open (the
  page's button and Doodle's `hand_off` alike: `prototypeToHandOff`,
  `actions.ts`); the button says why (`hand-off-needs.ts`).
- **Showing it:** Doodle's `ask` with kind `ready` (`ask-tool.ts`,
  `asks.ts`), the last step before a hand-off; it is refused while ways or
  a choice wait on the board. A prototype is never needed first.
- **The builder** never decides one of these itself: it asks on the card.
- **The owner's assistant** shows the result before `card agree` (the
  `kobble` skill).

Older explorations may hold cards of the earlier kinds (`confirm`, `result`)
and picks marked as shaping; they show as they were, answered ones folded.

## Where it lives

`packages/server/src/extensions/explorations/` (`asks.ts`, `ask-tool.ts`,
`actions.ts`), the chat card in
`packages/dashboard/src/extensions/explorations/ask-widget.tsx`, its words in
`chat.json`. Doodle's guides are `exploration-coach.md` and
`exploration-journeys.md`.

## What was checked

`doodle-tools.test.ts` and `exploration-ask*.test.ts` (the limits, the
ready kind, the hold), `hand-off-needs.test.ts`, `chat-ask.test.ts`. The card
was not looked at in a browser with a real hand-off.
