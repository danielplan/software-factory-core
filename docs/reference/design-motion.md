# Motion and quick actions

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: how does a page of Kobble move, and what does a row of a list offer without being opened?

Part of [the design system](design-system.md): rules every page uses, so a
page does not write its own.

## Motion

Motion helps a person see what changed; it never makes them wait.

- **Quick and gentle:** 150–250 ms, an ease-out curve. Nothing bounces or
  loops without a reason.
- **What may move:** something opening or closing (a release in Settings ›
  Updates, a **More**), something coming in (changes fading in one after
  another, 40 ms apart, the first eight), a spinner while the product works
  (**Try again** while it checks), and a soft light on something that happens
  by itself ("Arriving by itself").
- **A list's rows:** a row coming in fades in and rises 4 px
  (`animate-thing-in`); a row that goes (handed off, explored, dismissed)
  slides 24 px away and fades (`animate-thing-out`), starting at the press,
  not when the server answers, and comes back if it did not go. Both are
  defined in `motion.css`; a page uses them, it does not write its own.
- **Folding:** a group's cards fold away and back in 200 ms (the height goes
  from full to nothing, `grid-template-rows`); a folded group is out of the
  keyboard's reach too (`inert`).
- **A stack of new things while Sieve reads:** the two cards behind the front
  one slide 18 px out and back in turn (`animate-stack-back-a`,
  `animate-stack-back-b`) and a soft blue light sweeps across the front card
  (`animate-stack-sweep`), all in `motion.css`. No pulsing dots anywhere.
- **Buttons answer a press:** a pill shrinks a little while pressed
  (`active:scale-95`) and changes colour on hover.
- **Nothing moves under `prefers-reduced-motion`:** `index.css` turns every
  animation off and shortens every transition, so each piece must read well
  standing still.

## Quick actions

**Quick actions** on a row of a list are always shown, never only on hover
(a phone has no hover): the one to press first is a small grey pill, the
other an outlined white pill, and a small round X for the one that throws
it away; no black, green or blue pill sits in a list (blue is for the page's
one button that adds or starts something); on a phone
the pills show only their icons. A row that is ready for the main action
has a small green check on its round icon (`--source-app`). A source with no
colour of its own (the Backlog) and someone no persona stands for share one
grey round tile, each with its own glyph (an inbox, a person).
