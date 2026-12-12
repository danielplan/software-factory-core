# What you'll get

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does Doodle show before a hand-off when the team said "you decide", which lines are asked, and what holds the hand-off?

## What it does

When the team leaves parts to Doodle, the result is still what they expect
([decision 0074](../../decisions/0074-you-decide-still-shows-what-will-be-built.md)).
Before a hand-off Doodle shows one card in the chat, "What you'll get":

- two to four lines of what the person will see and be able to do when it is
  done, in the product's own words (not the plan);
- up to three **picks**: the plan's lines that would change it, each with
  Doodle's pick and one plain line why;
- **Looks right**, which agrees all picks at once, and **Change one**, which
  puts the cursor in the chat.

Nothing outcome-shaping open: no question at all, and nothing about code
structure, naming, tests or internals is ever asked.

## The rules

- **The test:** would another reasonable choice change what the person sees
  or gets? Doodle marks those proposed lines `shapes: true` (`write_card`).
  At most three are proposed at once, never in Testing (`writeLines`,
  `card.ts`).
- **The hold:** while such a line is only proposed, `planGap` says
  `shaping` and the hand-off is refused, whether by the page's button or
  Doodle's `hand_off` (`prototypeToHandOff`, `actions.ts`); the button says
  why (`hand-off-needs.ts`).
- **Showing it:** Doodle's `show_result` puts the card under its message
  (`asks.ts`, kind `result`); it is refused when no line shapes the outcome.
- **Looks right** sends the person's message and agrees the lines the card
  showed, only if their words are still the ones the team saw. Writing
  something else leaves them proposed, so the hold stays.
- **The builder** never decides one of these itself: it asks on the card.
- **The owner's assistant** shows the result and the picks before
  `card agree` (the `kobble` skill).

## Where it lives

`packages/server/src/extensions/explorations/` (`card.ts`, `asks.ts`,
`ask-tool.ts`, `actions.ts`), the chat card in
`packages/dashboard/src/extensions/explorations/ask-widget.tsx`, its words in
`chat.json`. Doodle's guide is `exploration-coach.md`.

## What was checked

`outcome-shaping.test.ts` (the hold, the cap, the card, Looks right, a plan
with only internal proposals), `hand-off-needs.test.ts`, `chat-ask.test.ts`.
The card was not looked at in a browser with a real hand-off.
