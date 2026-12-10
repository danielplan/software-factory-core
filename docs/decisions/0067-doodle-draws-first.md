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
  one of eight forms: storyboard, timeline, rules, message, screen, before
  and after, the data kept, a play-through. Doodle sends a few short words;
  the board draws them, sketch-like on purpose. Made-up names and figures
  are marked.
- The team answers each drawing on the board with **Yes**, **Change** (with
  their words) or **No**, said in the conversation at once.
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
