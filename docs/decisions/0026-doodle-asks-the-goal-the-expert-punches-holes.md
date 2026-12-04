---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# Doodle asks for the goal first; the Expert only punches holes

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Watching a team member start an exploration with a request about what to
build ("the data visible on the main page"), Doodle read the code, drew
what the main page shows, wrote a guessed goal itself ("the owner sees at a
glance …") and moved straight on to a choice of four ways. Since 0.15.3
Doodle keeps a goal line and steps back on long prototype chains, but it
still guessed the goal on its own and then followed the request as it was
asked. The Expert, meanwhile, also asked what the team wants to achieve
before judging the plan, so both kobolds did a bit of the same job and
neither did it fully. During planning Doodle also talked about the
builder's time ("30–60 minutes, within your 60-minute limit"), which is not
what the team was deciding. How should the two split the work, so the plan
serves what the team really wants and holds up?

## Considered Options

- Keep it as it is: Doodle guesses the goal and draws at once, the team
  corrects it.
- Doodle asks for the goal first and keeps it on the board in the person's
  words; the Expert drops goals and only tries to break the plan.
- A separate goal step (a form) before an exploration can start.

## Decision Outcome

Chosen: Doodle asks, the Expert breaks.

- **Doodle: the point of the change.** On a new exploration, and when a
  request changes direction, Doodle's first answer asks about the goal
  (what should be better, for whom, how they would notice), before it
  reads the product's code, draws or offers choices. One short question at
  a time, in plain words, with two or three tap answers when they help;
  never a guessed goal written down as agreed.
- **A Goal card** beside the problem, on every board: the goal in the
  person's own words, kept by Doodle (`set_goal`: the question it asked,
  the words, whether they agreed), open until the person agrees, and
  written by the person on the card when they like (that agrees to it).
  It replaces the "Goal:" line Doodle wrote on the plan card; the spec the
  builder gets opens with it.
- **Weighed against the goal.** Every choice's first point is how well
  each option serves the goal, and Doodle recommends the one that serves it
  best. When a request does not serve it, Doodle says so in a line and
  names what might serve it better (`push_back`); the team decides, and
  nothing is blocked.
- **Light.** A small change on a clear goal is the short path: no goal
  questions again.
- **The Expert: holes only.** Once there is a plan, a prototype, a tech
  choice or a hand-off, it tries to break it: what fails, forgotten cases
  (empty, old or missing data, errors, no connection, many items,
  permissions), what is hard to undo, what the data or tech cannot do, what
  a real person would trip over, and whether the plan reaches the agreed
  goal. It never asks about the goal or restates the problem. Its moments,
  its one point and the folded rest stay as in
  [decision 0025](0025-one-expert-in-the-group-chat.md).
- **The builder's time only at hand-off.** While planning Doodle says
  nothing about the estimate or the team's limit for one card; it gives
  the estimate once, when the plan is done and it offers to hand off.
  Numbers that belong to the product (after how many minutes a reading is
  old) stay plan decisions like any other.
- **For the study**, the usage log records the goal asked, changed and
  agreed, and each push-back.

### Consequences

- Good, because the plan is built on what the team wants rather than on
  Doodle's guess, and every choice says how it serves that.
- Good, because the two kobolds no longer overlap: one helps the team find
  and reach the goal, the other looks for what breaks.
- Bad, because a new exploration takes one or two more turns before the
  first drawing; the short path and tap answers keep it light, and the
  team can say "go on" at any time.
- Neutral: older explorations have no goal; their Goal card shows it open,
  and nothing about them breaks. A "Goal:" line already on a plan card
  stays as it is.

## More Information

[Explorations](../reference/features/explorations.md#the-goal-first),
[decision 0025](0025-one-expert-in-the-group-chat.md).
