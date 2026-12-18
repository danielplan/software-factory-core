---
status: accepted
date: 2026-12-17
decision-makers: the maintainer
---

# Screen ways are built from the product's real parts

[Knowledge base](../index.md) · [Decisions](index.md)

Changes how Doodle draws a screen in
[0077: Doodle decides the rest, draws in HTML, and has a slim set of tools](0077-doodle-decides-the-rest-and-draws-in-html.md);
what the drawing's frame allows
([0084](0084-sketches-have-no-word-limits-and-ways-are-prototypes.md)) and the
rule that sketches come before prototypes
([0088](0088-doodle-explores-with-sketches-first.md)) stay.

## Context and Problem Statement

Doodle drew a screen way as HTML or SVG it wrote itself, guessing the product's
look from its pages and pictures. The sketches stayed schematic, so the team
asked for a prototype to find out whether Doodle had understood, which defeats
sketching first. How does a sketch look like the product and stay a picture made
in seconds?

## Considered Options

- Render the real components in an isolated route of the product and show them
  in the board (a frame or a screenshot).
- Keep drawing by hand, with more of the product's tokens.
- Tell Doodle the product's real parts, and have it build the drawing from their
  real markup and styles, only the part the choice is about.

## Decision Outcome

Chosen: the third.

- **Every turn Doodle is told the product's real parts** (`component-words.ts`):
  its components with what each is for, and the gallery it keeps to see a part
  alone. It reads the ones it uses and names none that does not exist.
- **The picture is HTML and CSS from those parts**, with the made-up world's
  sample data and the product's words, in the drawing's sandboxed frame. Nothing
  is built or started, so two to four ways still appear at once, stacked.
- **Only the part the choice is about**, with the little around it that gives
  context, never a whole page unless the way is about the page. A part that does
  not exist yet is the one thing drawn in the product's style; nothing marks it.
- **With no gallery**, Doodle copies the real markup and the rules of its class
  names from the code. In the plan's UI/UX it says which way it took.

An isolated render route needs a server start and a screenshot in every
product's copy: minutes, not seconds, and the frame runs no code. It can be
added later where a product keeps a gallery the factory can start.

### Consequences

- Nothing for a company to do: the guide and the list come with the core.
- Parts are found by folder name; a product keeping them elsewhere gets no list
  and is drawn as before, in its tokens.
