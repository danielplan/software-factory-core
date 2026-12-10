---
status: proposed
date: 2026-12-10
decision-makers: the maintainer
---

# Doodle draws first, on the board

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

An exploration leaned on prototypes: most answers ended in Tinker making or
changing one, a few minutes each, sometimes failing. Most open questions
are not about a screen at all (when something happens, what happens in
which case, what a customer reads), and the team decides by seeing and
reacting. The chat carried questions that shaped the product, and they
scrolled away. How does the team see the open question quickly, and keep
what matters in view?

## Considered Options

- Keep prototypes as the main picture, and make Tinker faster.
- Doodle changes a ready copy of the app itself, with no Tinker.
- Doodle draws the open question on the board in one of a few forms, in
  seconds; the real app only when the team asks.

## Decision Outcome

Chosen: Doodle draws first, on the board.

- A new kind of thing on the board, a **drawing** (`draw`, `redraw`), in
  one of nine forms: storyboard, timeline, rules, message, screen (a UI
  sketch in a phone or browser frame), screens (a flow of two to four),
  before and after, the data kept, a play-through. Doodle sends a few short words;
  the board draws them, sketch-like on purpose. Made-up names and figures
  are marked.
- **Chat or board: does the answer end up in the plan?** Then it is a
  decision and goes on the board, drawn as Doodle's best guess with the
  open spot marked. The chat (`ask`) only checks alignment: did I get you
  right, which reading did you mean, a fact only you know, go on? Two or
  three answers, never several to tick. This narrows decision 0029.
- The team answers each drawing on the board: **Looks right** in its bar,
  or a **comment** under it; open spots (marked `?`) are chips that start a
  comment about that spot. Said in the conversation at once.
- A decision that is really the team's is an open row or a choice on the
  board, not only a question in the chat; the chat keeps quick questions.
- A prototype is made only when the team asks to try it in the app, or
  when how it feels is the one thing left.

### Consequences

- Good: a picture in seconds, not minutes, and nothing to fail.
- Good: what shapes the product stays on the board, where it is answered.
- Bad: the real app is seen later, at a prototype or at the pull request.
- Open: Doodle changing a ready copy itself (no Tinker) is the next step
  for "try it in the app".
