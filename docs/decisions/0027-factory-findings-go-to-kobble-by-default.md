---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# A retrospective's factory findings go to Kobble by default, in general words

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

[Retrospectives](../reference/features/retrospectives.md) came with
sending the factory's problems to Kobble's feedback board switched off:
the board is public, and a finding, with the lines from its trace, shows a
little of what was built. Off by default, it stayed off: no team switched
it on, so the problems Kobble itself causes (a step with no time limit, a
missing guide, a hook that hangs) never reached the people who could fix
them. How do they reach Kobble without showing the team's work?

## Considered Options

- Keep it off by default, and ask the team to switch it on.
- On by default, sending the finding as it is.
- On by default, sending only Kobble's problem in general words, and
  keeping back what cannot be said so.

## Decision Outcome

Chosen: on by default, in general words. It reverses the off-by-default
choice of the pull request that brought Retrospectives.

- **On unless switched off.** The switch is kept only once the team uses
  it; never used is on. A factory from before, whose file always said off
  whether or not anyone chose it, is read as never chosen, so it is on
  too. A team that switches it off keeps it off.
- **Only Kobble's problem.** The kobold writes a factory finding's title,
  what and why for a public board: the step, check, hook, skill or guide,
  time limit, or missing file or tool, in general terms. The lines from
  the trace are never sent; they stay on the team's computer.
- **Checked before sending.** The words are checked against the team's
  own, from its factory (the company's and brand's names, the products'
  names, ids and folders, the project's path and folder name) and against
  emails, web addresses, paths on the computer and quoted code. Sent by
  itself, a finding with any of these waits on the page, as before; sent
  by the team, they are taken out.

### Consequences

- Good, because the problems Kobble causes reach its makers from every
  factory, without anyone remembering a switch.
- Good, because no trace line, path or name of the team's goes on the
  public board, even when the kobold slips.
- Bad, because a team that once chose off under the old switch is on
  again: its choice could not be told apart from never choosing. It is
  said in the release, and the switch is on the Retrospectives page.
- Bad, because the check knows only the names the factory lists; data or
  people named in other words rest on the kobold's instructions.
- Neutral: a product called by a word common in Kobble's own talk ("app",
  "web", "api") is not checked by that word.

## More Information

[Retrospectives](../reference/features/retrospectives.md),
[the feedback board](../reference/features/feedback-board.md).
