---
status: accepted
date: 2026-12-12
decision-makers: the maintainer
---

# Sprocket finds out what is wrong and presses the page's buttons for the team

[Knowledge base](../index.md) · [Decisions](index.md)

Replaces part of [0010: Sprocket is the guide](0010-sprocket-is-the-guide.md):
Sprocket is still the guide and still hands work on, but it no longer
"does nothing alone".

## Context and Problem Statement

A factory's board looked stuck: the page said it could not read the
factory. The factory was running an older Kobble from memory than the one
installed on disk. Sprocket could not see that, and could not do anything
about a stuck card but send an answer to the builder: pausing a card,
closing one already done, merging, putting one back in To do, starting a
part again or looking for updates all meant Sprocket saying which button to
press, and the team finding it. When things get stuck, the team wants help
that finds out what is wrong and sets it right.

## Considered Options

- Keep Sprocket as a guide that changes nothing (0010).
- Give Sprocket a shell and the tracker's command line.
- Let Sprocket press the page's own buttons, the same routes the page
  calls, once the team agrees, and find out what is wrong first.

## Decision Outcome

Chosen: the page's buttons. Sprocket reads how the factory is doing
(`factory_health`: the Kobble it runs against the one installed, the parts,
the board, the builder, stuck cards, questions, updates) and a card
(`look_at_card`), says what is wrong, and may set it right by pressing a
button for the team (`kobble/support-buttons.ts`): it calls the route the
page's button calls, so the same checks and refusals hold. Kobble's own
buttons (the parts, the updates) are Sprocket's; an extension gives its
buttons through its plug (`buttons`), and they leave with it. Where the
board and the tracker disagree, the Factory also gives a few hand-offs that
set a card right where it is tracked (move, stuck mark, comment).

- A button easy to undo (pause, resume, read the board again, start a part
  again, look for updates) is pressed as Sprocket says it.
- One hard to undo or seen outside Kobble (close, merge, take back, back
  to To do, a change asked, stopping a part, update, a move or comment
  where cards are tracked) is pressed only after the team said yes to the
  exact action; one yes is one press. A yes to merge in Sprocket's window
  is the owner's Merge click ([0070](0070-merge-only-when-asked.md)).
- Releases and settings stay on their pages. Sprocket never writes the
  product's code, plans a change (Doodle's), or changes a file; it has no
  shell.

### Consequences

- Good, because a stuck factory is found out and set right in one
  conversation.
- Good, because Sprocket can do nothing the page cannot: every action has
  one way, and its checks.
- Bad, because the yes is asked for by Sprocket's guide, not enforced by a
  button the person presses; a wrongly read yes presses a button. Each
  press says in the window what it did.

## More Information

[Sprocket](../reference/features/sprocket.md); the guide is
`packages/skills/guides/support-kobold.md`.
