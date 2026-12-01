---
status: accepted
date: 2026-12-01
decision-makers: the maintainer
---

# Kits and extensions as code come only from an app that embeds the core

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

An app that embeds the factory (it starts a project's factory itself and
uses it through its API) needs kits and extensions of its own, as code: a
kind of product only it makes, background work only it needs. A team's own
extensions are descriptions, never code
([decision 0014](0014-team-extensions-are-descriptions.md)). Where may code
that extends the factory come from?

## Considered Options

- From the project's factory folder, loaded when the factory starts.
- From the command line, as modules to load.
- Only from the app that embeds the core, passed to `startFactory`.

## Decision Outcome

Chosen: only from the embedding app. `startFactory` takes `kits` and
`extensions` (modules in the same shape as Kobble's), put together with the
same checks as Kobble's own; the command line and the factory folder bring
none. The app is code its developers wrote, installed and run on purpose,
like the core itself; a factory folder is written by the builder and the
team, and stays descriptions only.

### Consequences

- Good, because decision 0014 holds: nothing in a project's files runs as
  code in the factory.
- Good, because an embedding app needs no fork of the core for what only it
  needs.
- Bad, because the core's checks run by git hooks (`software-factory
verify`) do not know an embedding app's kits.

## More Information

[Embed the factory in another app](../how-to/embed-the-factory-in-another-app.md).
