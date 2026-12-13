---
status: accepted
date: 2026-12-13
decision-makers: the maintainer
---

# Doodle decides the rest, draws in HTML, and has a slim set of tools

[Knowledge base](../index.md) · [Decisions](index.md)

Supersedes [0075: "You decide" still shows what will be built](0075-you-decide-still-shows-what-will-be-built.md).
Refines [0068: Doodle draws first](0068-doodle-draws-first.md) and
[0017: The plan card is written while the team talks](0017-plan-card-written-while-talking.md).

## Context and Problem Statement

Doodle's guide had grown to over 8,000 words in two files and 37 tools, with
a rule for every case that had gone wrong once. Doodle spent its turns
asking about parts the team did not care about, holding a hand-off for lines
marked as shaping the outcome, and drawing in a fixed set of forms that
could not show most of what a product looks like. How does Doodle ask only
what matters, and draw what the team will get?

## Considered Options

- Keep adding rules for each case that goes wrong.
- A slim guide and slim tools, with the limits kept by the tools themselves.

## Decision Outcome

Chosen: the second.

- **The team decides only what matters for the product.** Doodle decides the
  rest and writes it on the plan as _proposed_, with why. The plan is
  Doodle's notes: the team is never pointed to it.
- **One open choice at a time**, two or three really different ways, each
  with a line on what it means. The hand-off is held only while a choice is
  open (no more `shapes` marks and no "What you'll get" hold).
- **Drawings are generative UI**: Doodle writes HTML or SVG, shown in a
  sandboxed frame (no script, no network, the product's design tokens),
  sized to its content. Open spots are marked `data-open="…"`. Mermaid stays
  for how bigger parts connect; the older forms still render.
- **The question box has two kinds**: _answers_ (two or three taps and their
  own words) and _ready_ (two to four lines of what they will get, with Hand
  off and Change something).
- **Tools 37 to 13** (the prototype tools stay Tinker's until the prototype
  section is rewritten): `draw`, `choice`, `decide`, `remove`, `arrange`,
  `look_at_board`, `name_exploration`, `ask`, `call_expert`,
  `add_exploration`, `plan`, `world`, `change_world`, `hand_off`. The tools
  hold the limits and refuse in a sentence; the guide no longer repeats them.
- **Voice rules** are said only in the turn prompt of a spoken message.

### Consequences

- Good: a guide of about 1,500 words; each limit is tested where it is kept.
- Good: Doodle's drawings show the real shape of a screen or a flow.
- Bad: nothing measures yet whether Doodle's starts got better or worse
  (it needs a real Claude key); the numbers are to be taken on the first
  real runs.
- A company has to do nothing: guide, tools and page ship together; older
  explorations show their old drawings and cards as before.
