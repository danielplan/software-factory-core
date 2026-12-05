---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# The factory asks the owner for a product's keys after the build, and no agent sees them

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A product often needs something from outside that only its owner can get:
the keys of a sign-in with Google, a payment service's API key, a mail
service's token. Until now the builder stopped on the card and asked for
"a credential". The owner, who is not a developer, then had to find out
alone what to make where, and where to put it in the code's folder. In one
team a person from outside had to step in to set up a sign-in with Google.
Getting such a key is a process with several steps that needs explaining,
and it often needs the app's real address, which only exists once the app
is built. And a key pasted into a card's comment, or into a chat with an
agent, is a secret where it should not be. How should the factory handle a
product's keys?

## Considered Options

- Keep it: the builder stops and asks on the card.
- Doodle or a setup helper walks the owner through it in a chat, during
  planning or the build.
- The builder names the key and builds on with a stand-in; after the
  build, the factory itself (no agent) asks the owner for it in a popup
  above the board, and keeps it where no agent reads it.

## Decision Outcome

Chosen: the factory asks, after the build, in a popup.

- **The builder names it.** In the product's `product.json`, under
  `setup`: the setting the product reads, a name, why it is needed, the
  owner's steps to get it (one plain step each), the page where it is
  made and the card. It builds with a made-up stand-in in `.env.example`,
  so the product works (or says plainly that it is not set up yet), and
  carries on: a key is no reason to stop.
- **Above the board, like what waits for the owner.** Each key not set yet
  shows under **Needs setup**, not as a column. **Set it up** opens a
  popup from the factory itself, with no agent: the steps, the page's
  link and a field for the key.
- **Kept where no agent reads it.** The factory writes the key into the
  product's own `.env`, next to its code, and makes sure git ignores it. A
  working copy never gets the owner's `.env` (its settings come from the
  examples), and the agents' rules forbid reading `.env` files. The page
  only learns that a key is set, never its value. A running product
  starts again with it.

### Consequences

- Good, because the owner gets the explanation at the moment they act on
  it, from the agent that knew what the product needs, without a person
  from outside.
- Good, because a key never passes through a card, a chat or an agent.
- Bad, because the real key is only tried once the owner sets it: the
  builder can check its work with the stand-in only. The owner sees in the
  running product whether the sign-in works.
- Neutral: a key that is set leaves the board, and is changed in Settings ›
  Connections › Product keys (the same popup). Removing one is done in the
  `.env` for now.

## More Information

[The Factory](../reference/features/factory.md#keys-a-product-needs),
[the factory folder](../reference/factory-folder.md).
