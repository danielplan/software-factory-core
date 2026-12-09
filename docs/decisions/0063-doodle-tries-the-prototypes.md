---
status: accepted
date: 2026-12-09
decision-makers: the maintainer
---

# Doodle tries the prototypes

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Asked how something behaves now (what stays on the page while a proposal
waits, what a button does after a step), Doodle could only read the code
and answer "I read the code but could not run it". Reading tells what
should happen, not what does, and a guess from the code explains the
product badly. How does Doodle check what really happens, and find ideas
the way a colleague who just used it would?

## Considered Options

- Doodle reads the code only (as before).
- Doodle tries the product as the factory runs it on this computer.
- Doodle tries the exploration's prototypes.

## Decision Outcome

Chosen: Doodle tries the exploration's prototypes, in a browser.

- **The prototypes already open signed in, with their made-up world**
  ([decision 0055](0055-the-factory-keeps-a-prototype-setup.md)), so no
  sign-in or real data is needed, and what Doodle clicks stays there.
- **A browser for each exploration**: Playwright's MCP server, the one
  Mimic and Bolt use, started for the first turn and kept between turns;
  closed after a quiet while. A browser that does not start leaves the turn
  without one, and Doodle reads the code as before.
- **`try_prototype`** starts a prototype (a variant and page when named)
  and gives its address.
- **When**: a question about how it behaves, tried before it is answered,
  with what was tried said in one line; and on its own, what it notices
  while trying comes as an idea or a question. Only short looks: a day of
  use stays a persona's test.

### Consequences

- Good: answers about behaviour come from the running prototype, and
  Doodle brings ideas from using it.
- Bad: a turn that tries something takes longer, and every exploration
  that talks runs a browser for a while.
- Not covered: the live app, and the product before any prototype exists.
