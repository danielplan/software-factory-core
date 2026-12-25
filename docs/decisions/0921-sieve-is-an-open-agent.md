---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# Sieve is an open agent: texts and tools, tickets on the board, goals not plans

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

**A core with texts.** How Sieve worked was spread over fixed guides, a fixed answer form and
several separate AI calls. A team could not see or change it, everything
arrived at once at the end, and what it got wrong could only be fixed in the
core. How should an agent of the studio be made?

**Tickets on the board.** What Sieve sorted stayed on one computer until it was handed off, so
teammates did not see the backlog. Signals hold people's words, which must
not leave the computer. Where do tickets live?

**Goals, then plans.** A handed-off bug got Bolt's plan from a quick look at the code, before
anything was run. The guess counted as agreed, and nothing asked whether the
fix corrected the cause.

## Considered Options

A core with texts:

- Keep the pipeline and let a team add to the prompts.
- A settings page with prompt fields.
- A stable core (page, records, tools, promises) and a folder of texts the
  agent works from, with one run that uses its tools as it sees fit.

Tickets on the board:

- Keep everything on the computer.
- Share signals and tickets through git.
- A ticket is an issue on the team's board; the signals behind it stay local.

Goals, then plans:

- Keep the quick plan and mark it as a guess.
- No plan at hand-off: the card says what should be true, Bolt finds the way
  and proves the cause, and the feature check asks whether it was corrected.

## Decision Outcome

Chosen, the three together:

**A core with texts.** Chosen: the core and the texts. Sieve is the first: its files ship in
`packages/skills/sieve/`, a project's own `factory/sieve/` replaces or adds
files, and what it may do is its tools. What must hold is code, so a text
cannot loosen it. The page shows the real files, to read.

**Tickets on the board.** Chosen: tickets on the board, through the `tasks` slot, from the first idea
until finished. This changes [decision 0078](0078-backlog-issues-are-signals.md):
an issue Sieve wrote is a ticket, marked, and never a signal. It replaces the
parts of [0051](0051-sieve-suggests-how-to-sort-the-signals.md) and
[0052](0052-sieve-goes-through-them-when-asked.md) where Sieve's things are a
page on one computer; 0052's "only when asked" stays.

What people said never goes to the board: a ticket holds a summary without
names, the count and the sources.

**Goals, then plans.** Chosen: no plan at hand-off. Sieve says what should be true and why, never how
to build it; the try-out says only what was seen. Bolt plans when building
(`implement`, its page for bugs); only an explored card keeps its agreed
plan. A bug fix that covers up goes back once, then to Review. When the goal
itself is the question, the card goes to Explore and the same card goes on
once agreed.

A clear bug the try-out has seen goes to To do by itself, unless a person has
had a hand in it; the rule is code, not Sieve's files.
_No longer:_ a person hands off every bug
([decision 1025](1025-nothing-leaves-signals-without-a-person.md)).

### Consequences

- Good: a team changes how an agent works by changing files, and sees them.
- Good: each thing placed is saved, so a round that stops loses nothing.
- Bad: the result depends more on the model; the tools must refuse what is
  wrong and say why.
- Good: everyone sees the same backlog, and hand-off moves one issue.
- Bad: two computers each sort their own signals into the same tickets.
- Bad: the board's rate limits and outages now matter; an unwritten ticket
  waits and is sent once later.
- Good: no guess is built as if it were agreed.
- Bad: building takes longer to start than from a ready plan.

### Confirmation

The tools' refusals are tested with a stand-in that tries to break them
(`sieve*.test.ts`). See [the explanation](../explanation/agents-as-a-core-and-texts.md).

`tickets.test.ts` and `ticket-text.test.ts`, with a pretend board.

`bug-check.test.ts`, `goal-question.test.ts`, `ready.test.ts`.
