# The products running in a step

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The feature check](feature-check.md)

**Type:** Reference · Answers: which steps of the build line find the copy's products already running, and how is one restarted?

## Always the copy's own code

A copy serves one card after another, so a server can stay behind in it (when
the factory ended without stopping it). Before it starts the copy's products,
for the feature check, Implement or Sieve's try-out, the factory stops what
still runs in the copy and its demos (`builder/leftovers.ts`), so they start
fresh. Other copies and the owner's own app are not touched. A product that
still answers without having been started here may run older code: the start
fails with a line saying so, like a product that does not start
([card 802](https://github.com/danielplan/software-factory-core/issues/802)).

## During Implement

Implement gets the same start, addresses, stand-ins and restart control as
[the feature check](feature-check.md) (`builder/implement-products.ts`, card
[#722](https://github.com/danielplan/software-factory-core/issues/722)), in
each of its sessions, also for work sent back: started by itself, the builder
was often refused and handed over changes nobody had seen. It is not told what
only the check writes (its Proof, Try it, the real AI).

A product that does not start does not stop building, and a browser is not
required: the prompt carries why it did not start, and the builder names in
its finish's `not_proven` what it could not see.

## Restarting a product

The factory gives the checker, and Implement, a scoped restart control for the
products it started for the step (`builder/check-control.ts`). Use the command
in the prompt with the declared product ID, for a product that does not reload
by itself or a promise that needs a restart. The control restarts that product
and waits for it to answer, also when it has stopped or failed since it was
started. Other products and the demo project stay in place. A product that was
running already, without the factory having started it, is not offered and never
touched. A refused or failed restart answers with why, and leaves the affected
proof pending
([card 844](https://github.com/danielplan/software-factory-core/issues/844)).
