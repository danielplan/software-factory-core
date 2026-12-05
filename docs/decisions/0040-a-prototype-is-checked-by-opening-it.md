---
status: accepted
date: 2026-12-05
decision-makers: the maintainer
---

# A prototype is checked by opening it, and made as fast as it can be

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype is there to be tried: the team looks at it, reacts, keeps it or
throws it away, and the build makes the real thing from it later, with its
own checks. Any time spent between asking and trying is time the team
waits. In one company's exploration, Tinker's own work took 40 to 80
seconds, but each run was handed 120,000 characters: the code maps of all
eight products, although the prototype was in one app and the explorer had
named its files. A change in the same conversation got all of it again. The
maker also thought as long as the kobolds who talk (high effort), and the
start command could not start the app until Tinker had changed a file in
it, because nothing told it which app the prototype was in.

The question was also asked whether a prototype's save should run quick
code checks (formatting, types).

## Considered Options

- Run the quick checks (format, type check) on each save.
- No code checks; the prototype is checked by opening it.
- Keep everything as it is.

## Decision Outcome

Chosen: no code checks; a prototype is checked by opening it, and what
Tinker is given and does is cut to what the prototype needs.

- **No code checks on a prototype.** Its saves skip the git hooks (as
  before: `LEFTHOOK=0`), Tinker runs no tests, lint or builds, and the
  factory's only check is that the prototype starts and its page answers.
  Formatting, types, tests and review belong to the build, which starts
  from the prototype and checks everything.
- **Only the products it is in.** The product a prototype is in is the one
  holding the files the explorer named where Tinker starts (or the change
  names), the deepest folder when products nest; else what Tinker changed.
  Tinker gets only those products' code maps (all of them when nothing
  says), and it is kept beside the copy (`<copy>.product`).
- **A change in Tinker's own conversation is only the change.** The problem,
  the question and the maps are already in that conversation; they are sent
  again only when it has to start a new one.
- **The start command is told the product.** `FACTORY_PRODUCT` holds its
  folder, relative to the project, so the right app runs while Tinker works
  and the check after it is quick.
- **Tinker thinks less.** Its effort is medium unless someone picks low or
  high (Settings › AI models › Thinking before making).

### Consequences

- Good, because each Tinker run reads a fraction of what it did, and a
  change is a few lines.
- Good, because the prototype can run from the start, so the team watches
  it change and the check after it does not wait for a cold start.
- Bad, because a prototype's code may not pass the product's checks; the
  build fixes that as it builds.
- Bad, because a prototype that spans a product nobody named gets only the
  named products' maps; Tinker can still read any file.

## More Information

[Prototypes](../reference/features/prototypes.md),
[Settings and updates](../reference/features/settings-and-updates.md).
