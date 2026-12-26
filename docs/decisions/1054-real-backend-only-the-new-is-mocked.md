---
status: accepted
date: 2026-12-26
decision-makers: danielplan
---

# What exists is real, what is new is mocked

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype ran on a pretend backend for everything. It showed the new screen,
but not the product: made-up rows instead of the team's kind of data, rules of
the real backend missing, and nothing saying what was pretend. The builder then
had to work out which of it was real. What should a prototype run on?

## Considered Options

- Keep the pretend backend for everything.
- Build the real backend for every change.
- Run the product's real backend in the copy, and mock only the requests it
  does not know yet.

## Decision Outcome

Chosen: the third.

- The backend runs in the prototype's copy, on the copy's own data.
- A request the backend does not know is answered by a mock, which remembers
  what was saved until **Start over**.
- When the answer is what is being tried (a price, a free slot), or an old part
  of the product has to use the new data, that is built for real.
- The mocks are files in the copy, and the list of what is mocked is read from
  them. The full screen shows it, the card carries it, and the factory's checks
  refuse to finish a card while a mock is left.
- A product without a backend, or one that cannot run here, is mocked as a
  whole, as before.

Mocks sit **between the app and the backend**, in a small server Kobble starts
beside the prototype. A service worker in the browser would not see the
requests an app makes on its server.

### Consequences

- Good: what the team tries behaves like the product, and what is pretend is
  said.
- Good: the builder gets a complete list of what is still to build.
- Bad: a project has to say how its backend starts (`prototype.start`); until
  then the whole backend stays mocked.

### Confirmation

`packages/server/test/prototype-mocks*.test.ts`.
