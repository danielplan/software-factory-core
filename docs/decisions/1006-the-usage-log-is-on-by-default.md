---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# The usage log is on by default, while only test users use Kobble

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The usage log was off unless a team switched it on. For a new project that is
easy to miss, and what was not written down cannot be made up later. A line
also did not say which Kobble version was running, so what was seen before and
after an update could not be told apart.

## Considered Options

- Keep it off and ask each team to switch it on.
- On when nothing was chosen, and say so once.

## Decision Outcome

Chosen: the log is on when nothing was chosen, in new and in existing
projects. Whoever chose Off keeps Off, and an update never switches it on
again. Where it is on only because of the default, one line says so, with a
link to the setting, until it is closed on that computer. Nothing about where
the log is kept or what it records changes: it stays on each computer, outside
the repository, and is never sent. Each line says the Kobble version
(`kobble`); older lines without one stay valid.

**To be looked at again before anybody other than test users uses Kobble.**

### Consequences

- Good, because a test user's use is recorded from the first day.
- Good, because the team is told and can switch it off in one place.
- Bad, because a default that records is one a person may not expect.

## More Information

The default is said once, in `packages/core/src/agents/usage-settings.ts`.
