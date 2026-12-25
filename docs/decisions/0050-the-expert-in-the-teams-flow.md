---
status: hand-off parts superseded by 0074
date: 2026-12-06
decision-makers: the maintainer
---

# The Expert in the team's flow, and no Build this

[Knowledge base](../index.md) · [Decisions](index.md)

> The hand-off parts (Fix it, a point passed to Doodle in the team's words,
> naming the fix, Tidy up) are superseded by
> [decision 0074](0074-the-expert-makes-its-own-changes-on-do-it.md): the
> Expert makes the change itself on Do it.

## Context and Problem Statement

The Expert could only be asked by typing "@Expert" in the chat, and the
team did not know it could. Its smaller notes were kept but never shown,
and many were about wording, translations or data, which do not matter in
a prototype. A choice showed its options with no word on what each one
brings with it. When everything had settled nobody said where things
stood, and Build this on a prototype's bar asked the team for a step that
was almost always obvious: with one prototype on the board, that is the
one to build.

## Considered Options

- Keep asking by typing, smaller notes hidden, Build this.
- The Expert in the flow: asked from the cards, its notes where they apply,
  Doodle wrapping up, the only prototype built without a press.

## Decision Outcome

Chosen: the Expert in the flow.

- **Get Expert opinion** on a choice or prototype card asks it about that
  card; **Ask the Expert to check the board** (top right) about all of it.
  Both say "@Expert …" in the chat, as typing would. While it looks, the
  card glows and a light reads down it, and the chat shows what it looks
  at.
- **Notes under a choice's options**, before anything is picked: what an
  option brings with it that nobody named, or a claim that does not hold
  (`options` in its answer, `expert` on the option).
- **Small things on how a prototype looks** go on the prototype's card,
  each with what kind of thing it is (cut, contrast, size, align, spacing,
  overlap, tap, other), with **Tidy up** handing them to Tinker as one
  change. They are about the picture only: never wording, translations,
  data, product or tech, which are left out. The UI rulebook adds how to
  see what can be done (Norman's signifiers and mapping, NN/g's flat
  cues) and visual design (scale, hierarchy, balance, contrast, proximity).
- **A point being fixed is named in a few words** (`fixing`) while Tinker
  works on it, then says it is fixed. A point with no prototype to change
  is said to Doodle in the team's words.
- **Doodle wraps up** (`wrap_up`) once Tinker is done, the Expert has
  looked and nothing waits: what is still open, what they can do next, and
  Send it to be built, Show on my phone and Check the plan under it.
- **No Build this.** The only prototype on the board is the one handed
  off, agreed or not; with several, the team tells Doodle which one, and
  Doodle marks it (`agree`). This replaces the Build this press of
  [0018](0018-board-by-topic-only-the-prototype-agreed.md) and narrows
  [0003](0003-build-from-the-agreed-prototype.md).

### Consequences

- Good, because the team finds the Expert where it is working, and its
  notes sit next to what they are about.
- Good, because a board with one prototype goes to the builder without a
  step nobody understood.
- Bad, because a team with several prototypes must say which one in
  words; the hand-off refusal says so.

## More Information

[Explorations](../reference/features/explorations.md),
[Prototypes](../reference/features/prototypes.md).
