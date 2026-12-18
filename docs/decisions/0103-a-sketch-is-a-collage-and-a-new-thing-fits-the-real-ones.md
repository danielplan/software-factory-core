---
status: accepted
date: 2026-12-17
decision-makers: the maintainer
---

# A sketch is a collage, and a new thing fits the real ones

[Knowledge base](../index.md) · [Decisions](index.md)

Builds on [0101: Screen ways are built from the product's real parts](0101-screen-ways-are-built-from-the-products-real-parts.md),
which said a part that does not exist yet is drawn in the product's style and
nothing marks it. The rest of 0101 stays.

## Context and Problem Statement

A screen way made of real parts still has to show something the product does not
have yet (a filter, a banner, a column). Drawn freely, that piece drifted from
the real ones (its own colours, its own corners), or looked so real that the
picture was taken for the working app. How does a sketch show the idea in the
product's look, and stay a sketch?

## Considered Options

- Leave a new piece to Doodle's taste, as in 0101.
- Draw a new piece and mark it loudly (a tint, a "NEW" badge) so it is never
  taken for real.
- Tell Doodle to fit it, mark it quietly, and check in code that it uses only
  the product's look.

## Decision Outcome

Chosen: the third.

- **A screen way is a collage**: real pieces arranged for the idea, and the one
  new or changed thing drawn among them. The guide says it in a sentence; the
  list of parts Doodle is told each turn says how a new piece is made.
- **A new piece fits**: the product's tokens and the colours of the real pieces,
  the words and tone of its labels, the behaviour of its kind. It is not called
  fake. When no part is close, the picture says "A new kind of part" and invents
  no style.
- **Only that piece is marked, quietly**: `data-new="Status filter"`. The frame
  draws a thin dotted outline and a small muted tag, no fill and no accent
  colour, so the mark never competes with the product. The sketch has no browser
  frame and no page chrome.
- **A plain-code check** (`new-pieces.ts`) holds a marked piece to the product's
  look before the drawing is saved: its `var(--…)` names must exist, and a
  colour it writes out must be a token's value or one the real pieces beside it
  use. A refusal says what to change; Doodle draws it again. Spacing and type
  are told to Doodle, not checked.
- **The end is unchanged**: after the pick, one line offers the picked way as a
  prototype in the real app. The collage is for iterating.

### Consequences

- Nothing for a company to do: the guide, the list and the frame come with the
  core, and no file a company writes changes. No migration.
- A new piece that takes its look from a class in a style block is not seen by
  the check.
- A piece that fits by colour can still differ in spacing; the guide and the
  list ask for the real values, and the team sees the result next to the real
  pieces.
