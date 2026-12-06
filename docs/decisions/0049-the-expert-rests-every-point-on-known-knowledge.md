---
status: accepted
date: 2026-12-06
decision-makers: the maintainer
---

# The Expert rests every point on established knowledge, and says it like a colleague

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The Expert's points read as opinions: nothing showed what a point was
based on (its source was kept hidden), and only screens had a rulebook.
Its words were squeezed into 90 letters and borrowed the board's labels
("A keeps opening on the lowest unit"), so a team that is not made of
developers could not read them. In the chat each point was a full card
with an area tag, a long fix button, two Why's and folded smaller notes.

## Considered Options

- Keep free judgement, with a hidden source.
- A closed rulebook: only rules listed in the factory may be cited.
- Established knowledge, open: every point names one known principle
  with a page to read it up; the rulebooks are examples, not a limit.

## Decision Outcome

Chosen: established knowledge, open.

- **No principle, no point.** Every point names one principle from a
  published source: a rule from the example rulebooks by its id
  (`product-rulebook.md`, `ui-rulebook.md`, `tech-rulebook.md`), or any
  other known principle with its name, its plain words and a link the
  Expert found online. Without one, the point is asked for again once,
  then dropped.
- **Product checks the concept, not the idea's worth**: rules that clash,
  cases the concept has no answer for, figures tried, pieces more than
  needed ([0045](0045-doodle-aligns-the-expert-checks-the-concept.md)).
- **Tech raises what is costly later** (ISO/IEC 25010): hard to undo, not
  reusing what exists, reliability, security, privacy, cost. How clean the
  code is is checked when the feature is built.
- **Shown as a small example**: every point tells what happens in two to
  four steps from the person's side, with the prototype's sample data (said
  to be made up), instead of squeezing the case into one abstract line.
  Screens are named by what is on them, not by the code's names.
- **Said like a colleague**: whole plain sentences in the team's words;
  never a prototype's letter or a variant's name, never a board label or
  an id. A point naming a letter is asked for again.
- **In the chat** the point is a raised hand, folded; opened, one card:
  what goes wrong, What happens (numbered steps), Suggestion, "Based on: …"
  folded (the principle's words, why it matters here, a Source link),
  Change it / Leave it. The smaller notes are kept, not shown.
- **The example rulebooks are in plain words** ("A situation the plan
  doesn't cover"), so the principle's name itself reads without jargon.

### Consequences

- Good, because the team sees what each point rests on and can read it up,
  and decides with that in hand (Change it / Leave it).
- Good, because the Expert stays open to any known principle, not only the
  ones the factory lists.
- Bad, because a point the Expert cannot ground is not said, even when it
  was right.
- Bad, because a principle outside the rulebooks is only as good as the
  page the Expert found; the link is shown so the team can judge it.

## More Information

[Explorations](../reference/features/explorations.md).
