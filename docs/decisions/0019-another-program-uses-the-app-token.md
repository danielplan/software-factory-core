---
status: accepted
date: 2026-12-01
decision-makers: the maintainer
---

# Another program uses the factory's app token, not the page's header

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The factory's buttons answer only its own page: a request must carry the
page's header, so another web page in the browser cannot press them. A
program on the same computer that works beside the factory (an app whose
agents need work built, or report what they run into) had no way in,
short of pretending to be the page. How does another program reach the
factory without opening the buttons to every web page?

## Considered Options

- Let the program send the page's header.
- Give the program the page's own routes behind a token.
- A small API of its own under `/api/app/`, with a token the factory makes
  and keeps.

## Decision Outcome

Chosen: a small API of its own with a token. The token is made once, kept
in `factory/settings/` (which git never sees, readable by its owner only)
and printed or replaced with `software-factory app-token`. Every request
carries it as `Authorization: Bearer`, compared in constant time, and the
API answers only this computer. It offers only what the plugs and the
`tasks` slot already offer: cards on the board, signals, and a stream of
what happens to them. The page's header stays what it was and does not
open the API.

### Consequences

- Good, because another web page still cannot press anything: it has no
  token, and the browser does not send one by itself.
- Good, because the API cannot do more than the extensions offer each
  other, and grows only with a plug.
- Bad, because the token is a secret on disk: anyone who can read the
  owner's files can use the factory. That is already true of the factory's
  other secrets in `settings/`.

## More Information

[The app API](../reference/app-api.md).
