---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# A line an agent reads stays only when it passes one test

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The pages for Build and Try it were short, and some of their lines still told
the AI how to do ordinary good work: how to find a bug's cause, what to look at
on a screen. Such lines take attention from the card and can work against each
other. Which lines belong there?

## Considered Options

- Keep advice that is usually right.
- Keep a line only when it passes one test.

## Decision Outcome

Chosen: the second. A line an agent reads in Build and Try it stays only when
the agent can't know it by itself, or when breaking it does real harm. This
holds for the pages and for what the builder's code tells a session. It holds
the same way for Doodle, the Expert, Sieve and Sprocket (card 1024).

What passes: what the card and the team agreed, facts about the copy, its
products and stand-ins, protection (data, secrets, accounts, other cards,
pushing, tests), honesty about what was seen, and what the person who decides
needs. How to go about the work does not.

### Consequences

- Good: the card gets the agent's attention.
- Good: the next line has a test to pass before it is added.
- Bad: a habit a team wants has to be written in its `our-way.md`.

### Confirmation

With the real AI and made-up data, the same cases ran before and after for
Doodle, the Expert, Sieve and Sprocket (card 1024, its run page).
`packages/skills/test/skills.test.ts` holds the lines against harm,
`packages/server/test/pages-gone.test.ts` that nothing points to a gone page.
