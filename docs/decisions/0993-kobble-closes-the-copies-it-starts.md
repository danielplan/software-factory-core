---
status: accepted
date: 2026-12-26
decision-makers: the maintainer
---

# Kobble closes the copies it starts, and the AI there is made up unless it is what is tried

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Kobble's own demo filed real issues on GitHub. A prototype's copy was started
with the owner's whole environment, keys too, and only a guide's sentence said
to make outside services up. A copy also used the real AI for every card that
touched it. Where does the protection belong, and when is the AI real?

## Considered Options

- Advice in every kit, and stand-ins each product writes.
- A guard in each product's starter.
- Kobble closes every copy it starts.
- For Node: the permission model (`--permission`), or a preload that refuses
  connections.

## Decision Outcome

Chosen: Kobble closes every copy it starts, with a preload
(`outside/guard.mjs`). It covers products that exist and libraries that call
out by themselves. The permission model allows or refuses all of the network,
so it cannot let this computer through. A proxy setting would miss what
ignores it, such as SMTP.

The AI is made up in a copy unless how it behaves is what is tried; `realAi`
in `product.json` now says the real AI can be had, no longer that it is used.
This changes "the AI is never a pretend one": that stays true for what is
about the AI.

The starter shows the made-up twin and the situations by example; no new
instructions are written.

### Consequences

- Good: nothing made up reaches the outside, also from a product that exists.
- Bad: programs that are not Node are not covered.
- Bad: a product without a twin, such as Kobble's own, must switch the real
  AI on to try anything that uses it.

### Confirmation

`packages/server/test/closed-copy.test.ts`.
