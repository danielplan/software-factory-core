# What you'll get

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does Doodle show before a hand-off, and what holds the hand-off?

## What it does

**Hand off**, pressed in the top bar, in Doodle's wrap-up or in Sprocket's
window, is a turn for Doodle and never the hand-off itself
(`POST /api/kobble/explorations/hand-off-check`, `talk-routes.ts`). The chat
shows the team's words ("Hand it off. Check the plan first.") and Doodle runs
a **readiness check** on the plan: every journey step is covered in UI/UX and
in Tech, every Tech line names a real tool, and no Expert point is open. A gap
is asked in the chat, and only a plan that passes gets what follows. How it
walks a feature's journeys, digs at each step and plans an Install offer for a
missing tool is in
[decision 0093](../../decisions/0093-doodle-walks-the-journeys-and-checks-before-hand-off.md)
(a guide; tried by hand, not by a test).

Then Doodle shows one card in the chat, the question box's
**ready** kind
([decision 0077](../../decisions/0077-doodle-decides-the-rest-and-draws-in-html.md)):

- two to four short lines of what the person will see and be able to do when
  it is done, in the product's own words (not the plan);
- nothing else: the card fits one screen without scrolling, the lines and
  the two buttons. The journeys with their needs, what was settled and the
  checks stay in the plan, for the builder and Doodle, never on this card;
- **checked first:** before showing it, Doodle checks every line against the
  latest decisions in the chat and on the board, and fixes a line that
  contradicts one (its guide, `exploration-journeys.md`, pinned by
  `exploration-guide.test.ts`; that Doodle does it is tried by hand, the code
  enforces only the limits, `asks.ts`);
- **Hand off**, which says yes and Doodle hands it off (its `hand_off` tool),
  and **Change something**, which puts the cursor in the chat.

What the team did not decide, Doodle asks: a plan line it thought of itself
is **Doodle's idea** and holds the hand-off until the team answers it
([decision 0096](../../decisions/0096-doodles-assumptions-hold-the-hand-off.md)).
Nothing about code structure, naming or internals is ever asked.

## The rules

- **The hold:** a hand-off is refused while a choice is open
  (`prototypeToHandOff`, `actions.ts`) or a plan line is Doodle's idea
  (`ideasHeldBack`, `card.ts`; at Doodle's `hand_off`); the Hand off
  button stays off and says why (`hand-off-needs.ts`). The route
  `explorations/hand-off` (scripts) hands off at once, as before.
- **Showing it:** Doodle's `ask` with kind `ready` (`ask-tool.ts`,
  `asks.ts`), the last step before a hand-off; it is refused while ways or
  a choice wait on the board, or while a line is Doodle's idea. A prototype
  is never needed first.
- **The builder** never decides one of these itself: it asks on the card.
- **The owner's assistant** shows the result before `card agree` (the
  `use-factory` skill).

Older explorations may hold cards of the earlier kinds (`confirm`, `result`)
and picks marked as shaping; they show as they were, answered ones folded.
A card that once drew journeys, settled points or checks shows as its lines only.

## Where it lives

`packages/server/src/extensions/explorations/` (`asks.ts`, `ask-tool.ts`,
`actions.ts`), the chat card in
`packages/dashboard/src/extensions/explorations/ask-widget.tsx`, its words in
`chat.json`. Doodle's guides are `exploration-coach.md`,
`exploration-handoff.md` (the Expert and the hand-off) and
`exploration-journeys.md`.

## What was checked

`hand-off-check.test.ts` (the press is a turn for Doodle and hands nothing
off), `ready-card.test.ts` (the card and its limits),
`hand-off-press.test.ts` (the click, the words in every language),
`doodle-tools.test.ts` and `exploration-ask*.test.ts` (the limits, the ready
kind, the hold), `hand-off-needs.test.ts`, `chat-ask.test.ts`. Doodle's own
check and the card drawn from a real turn are tried by hand.
