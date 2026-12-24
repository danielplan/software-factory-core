---
status: accepted
date: 2026-12-24
decision-makers: the maintainer
---

# The test files run side by side, each in a process of its own

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Every card waits for the full tests, once per round. They ran in one process
(`--test-isolation=none`, with no reason written down), on one core: with
coverage, over eight minutes on a busy computer with twelve cores.

## Considered Options

- Keep one process and only shorten slow tests.
- Run the test files side by side with Node's runner, a process per file.
- Split the run into groups of our own and add up their coverage.

## Decision Outcome

Chosen: the second. Node starts the processes and adds the coverage up itself.
At most 4 run at once, and never more than half the computer's cores, since
other cards are built beside a run. One named test file still runs in one
process.

So test files share nothing on the computer: a test holds its ports before it
uses them. How: [the commands](../reference/conventions/repository.md).

### Consequences

- The full run takes about 3 minutes on the same computer
  ([run](../../factory/runs/issue-939-tests-side-by-side.md)).
- A process ends with its file, so work one test leaves running no longer
  covers code for another.
