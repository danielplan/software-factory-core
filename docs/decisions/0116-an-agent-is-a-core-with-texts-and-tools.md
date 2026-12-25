---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# An agent is a stable core with a folder of texts and a few tools

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

How Sieve worked was spread over fixed guides, a fixed answer form and
several separate AI calls. A team could not see or change it, everything
arrived at once at the end, and what it got wrong could only be fixed in the
core. How should an agent of the studio be made?

## Considered Options

- Keep the pipeline and let a team add to the prompts.
- A settings page with prompt fields.
- A stable core (page, records, tools, promises) and a folder of texts the
  agent works from, with one run that uses its tools as it sees fit.

## Decision Outcome

Chosen: the core and the texts. Sieve is the first: its files ship in
`packages/skills/sieve/`, a project's own `factory/sieve/` replaces or adds
files, and what it may do is its tools. What must hold is code, so a text
cannot loosen it. The page shows the real files, to read.

### Consequences

- Good: a team changes how an agent works by changing files, and sees them.
- Good: each thing placed is saved, so a round that stops loses nothing.
- Bad: the result depends more on the model; the tools must refuse what is
  wrong and say why.

### Confirmation

The tools' refusals are tested with a stand-in that tries to break them
(`sieve*.test.ts`). See [the explanation](../explanation/agents-as-a-core-and-texts.md).
