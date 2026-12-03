---
status: superseded by 0025
date: 2026-12-01
decision-makers: the maintainer
---

# Reviewers are called over while the team plans, not run as a step

[Knowledge base](../index.md) · [Decisions](index.md)

Superseded by [decision 0025](0025-one-expert-in-the-group-chat.md): one
Expert in the group chat replaces the bench, the raised hands and the panel.

## Context and Problem Statement

People who plan their own software in an exploration have ideas of their
own, but often don't know what good UI is and can't judge the technology.
Doodle plans with them, so it also judges its own plan, and the checks only
come after the build (Check the feature). The team needs outside eyes on
the screens and on the plan while it can still change cheaply, and often
doesn't know what to ask. How do those eyes come in without turning planning
into a list of steps?

## Considered Options

- A review step before hand-off, run every time.
- Doodle asks the questions an expert would ask, itself.
- Reviewers the team calls over, to a thing on the board, who also raise
  their hand by themselves.

## Decision Outcome

Chosen: reviewers called over. Three of them sit at the table on the board:
the **UI expert**, the **tech expert** and the **product expert**, and the
test user (a persona,
through Testing) when Testing is installed.

- **Called, not scheduled.** The team drags one onto a thing (where to look
  first), clicks it, or asks Doodle ("UI expert, have a look"). No question
  is needed: each does its usual check.
- **The whole board, its part first.** It always looks at the whole board and
  picks what matters for its part, and pins each note to the thing it is
  about.
- **Its own conversation.** Each look runs apart from Doodle, read-only,
  with its own guide (`ui-expert.md`, `tech-expert.md`, `product-expert.md`). It does not see
  Doodle's reasoning, only the board, the plan card, the prototype's code and
  pictures, the product, and the team's house rules.
- **Questions, not changes.** It asks one thing back when its judgement
  depends on it, then leaves at most three notes, each naming where its
  knowledge came from. The team fixes a note (Doodle takes it up), keeps it
  as it is, or asks why.
- **A raised hand.** When something it watches changes (a prototype made or
  changed, a choice or plan line about how it works), it looks by itself
  after a moment, starting from what is new since its last look, never when
  nothing changed and at most once in ten minutes, and its hand stays up until the team opens it. Doodle hears its
  notes with the team's next words and raises the first when the topic at
  hand is settled.
- **Grounded, and it learns the team.** The UI expert cites a rulebook from
  published sources (usability heuristics, WCAG 2.2, platform guidelines,
  GOV.UK patterns); the tech expert names the established method or source
  it leans on. Every decision on a note is logged and never rewritten; from
  it a reviewer proposes a house rule ("one shop for now"), which counts
  only once the team confirms it, and wins over the rulebook.

- **The product expert (added 2 Dec 2026).** Watching a domain expert plan
  showed that Doodle mostly does what it is told without thinking it
  through again, and that its answers don't explain the idea behind a
  choice or lay out the ways to go. The product expert reads the plan again
  as a whole for the business (rules that clash, numbers that don't add up,
  cases nobody thought of, what is needed rather than asked for), and
  leaves notes only when something does not add up. It says the one
  obvious way in a plain line, lays out ways with their trade-offs only
  when there is a real choice, and explains an idea the team may not know
  in a plain sentence. It raises its hand when the plan's Product
  part is written; a product note kept goes on that part.

- **One panel, three experts (added 3 Dec 2026).** Watching the founder
  plan, calling one of three kobolds over felt like one decision too many:
  he asked for a button that "analyses everything" and a switch for advice
  that comes by itself, "not something continuous". The experts stay
  separate (each its own area, guide and conversation, none anchored on the
  others), but **Look at everything** runs all three on the whole board and
  gives one short list of at most three points, the most important first,
  each tagged with its area. A switch, **Speak up on their own**, turns the
  raised hands off or on. Calling one expert stays possible.

### Consequences

- Good, because the team gets outside eyes while planning, in their words,
  without having to know what to ask.
- Good, because each note says where it came from, so it can be checked.
- Bad, because each look costs a Claude Code run (about a minute); raised
  hands are limited for that reason, and Look at everything costs three
  runs and a short one to pick the list.
- Good, because the house rules and the decisions they came from are in
  git, readable and traceable, and nothing counts that the team did not
  confirm.
- Bad, because the house rules are kept for the whole factory, not for one
  person: Kobble does not know who sits at the computer.

## More Information

[Explorations](../reference/features/explorations.md#the-expert),
[decision 0018](0018-board-by-topic-only-the-prototype-agreed.md).
