# Movement

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what may move, and how?

**Use it for:** Something changed, or a kobold is working.

| Good                                            | Not           |
| ----------------------------------------------- | ------------- |
| the stack on Signals moves while Sieve reads it | a pulsing dot |

- 150 to 250 ms, easing out. It never makes anyone wait. Nothing bounces or loops without a reason.
- What a kobold works on moves while it works.
- The sidebar is calm: who is at work shows, and nothing there moves all the time. It is on every page, so it must not pull the eye.
- On a board card, only work this computer is doing right now moves; work on another computer, or waiting, stands still ([building status](../../features/building-status.md)).
- What may move: something opening or closing, something coming in (changes fading in one after another, 40 ms apart, the first eight), a spinner while the product works, a soft light on something that happens by itself.
- A row coming in fades and rises a little; a row that goes slides away and fades, starting at the press, and comes back if it did not go.
- Use `motion.css`, do not write your own. Nothing moves under `prefers-reduced-motion`, so everything must read well standing still.

**See:** `packages/dashboard/src/motion.css`
