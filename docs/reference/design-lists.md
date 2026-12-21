# Lists of cards

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: how does a list of things to sort look (the Signals page), and what does it show or leave out?

Part of [the design system](design-system.md): rules every list of this kind
uses, so a page does not write its own.

- **Each thing is its own compact card**, rounded, with a gap between cards:
  a little less padding and gap than a roomy card, but not cramped.
- **Groups fold.** Cards sit in groups with a title and a chevron that folds
  them; a group with no cards is not shown. Folding and the stack's movement:
  [motion](design-motion.md).
- **Buttons are small pills.** The main one is grey, the other an outlined
  white pill, the one that throws away a small round X. No black, green or
  blue pill sits in the list; the page has one blue button, the one that adds
  or starts something, beside the filter chips.
- **No counts of things** above the filters or in the chips. A pile of new
  things is one stack card with the real count inside it, not a list.
- **One weight for status text**; only the picked filter is slightly bolder.
- **A stuck card's kind shows at a glance.** Each kind has one colour, used by
  its chip, its icon and the card's left stripe, and a chip means one
  situation only. Red is only for a card that really gave up; a card that
  did not fail (Paused) is grey with nothing red
  (`stuck-kind.tsx`; the kinds: [stuck cards](features/stuck-cards.md)).

First built on the Signals page ([run](../../factory/runs/issue-595-signals-x24-rest.md),
[Sieve](features/sieve.md)).
