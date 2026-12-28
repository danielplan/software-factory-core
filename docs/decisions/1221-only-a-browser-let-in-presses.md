---
status: accepted
date: 2026-12-28
decision-makers: the maintainer
---

# Only a browser the owner let in presses the page's buttons

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A press was accepted when it carried the page's header. That stops another
web page, but any program on the computer can send a header. An agent with a
shell reaches the factory on localhost, so a hidden instruction in something
it reads could have it merge a card. How does the factory know that the owner
presses, when it serves its page to every program that asks?

## Considered Options

- A key written into the page: whoever asks for the page has it.
- A cookie: a browser sends it to every server on localhost, whatever the
  port, so a prototype an agent wrote would receive it.
- A password the owner types.
- Kobble opens the owner's browser with a ticket that works once, and the page
  keeps the key it gets for it.

## Decision Outcome

Chosen: the last. Only the owner's own browser ever sees the ticket, and
nothing has to be typed or remembered. The page keeps the key in its own
storage, which belongs to one address and port. Reading stays open to all, so
nothing that only looks at the factory breaks.

### Consequences

- Good: a program that can only ask over the network presses nothing, and
  cannot read the network's key either.
- Bad: each browser asks once, after the update that brings this.
- Bad: a program that reads all of the owner's files can still read the key.
  An agent's shell must hide `~/.kobble` and the browsers' own folders for
  this to hold.
- Bad: a program that answers at Kobble's address while Kobble does not run
  could show the owner's browser a page of its own, and read the key there.

## More Information

[Connected browsers](../reference/features/everywhere/connected-browsers.md),
[the owner's assistant](0072-the-owners-assistant-presses-the-buttons.md),
[another program's app token](0019-another-program-uses-the-app-token.md).
