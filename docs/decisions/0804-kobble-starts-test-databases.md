---
status: accepted
date: 2026-12-28
decision-makers: the maintainer
---

# Kobble starts and removes the agents' test databases

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Agents were refused everyday steps, and checks that needed a database were
skipped. Who may start and remove a test database on the owner's computer?

## Considered Options

- The agent starts and removes it itself, judged by auto mode.
- Kobble starts it for the agent, marks it, and removes only what is marked.

## Decision Outcome

Chosen: Kobble starts and removes it. A judge's yes is weighed each time, and
an agent tidying up could remove a database somebody works with without anyone
noticing; a mark that Kobble's code checks cannot be weighed away.

### Consequences

- Only kinds Kobble knows, named by a compose file, can be started; else the
  card's page says the database part was not tested.
- Agents are refused starting and removing database containers.
