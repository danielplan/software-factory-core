---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# A situation is offered only when the page shows it

[Knowledge base](../index.md) · [Decisions](index.md)

> Partly superseded by
> [decision 0102](0102-a-prototypes-states-are-the-moments-of-the-feature.md):
> a prototype's states are the moments of the feature, and sets of data are
> offered only when Doodle names them. What a page must read to show a situation still holds.

Builds on [0090: Every exploration has a made-up world, made from the product's data and general states](0090-every-exploration-has-a-world-made-from-general-states.md).

## Context and Problem Statement

The situation switch on a prototype's frame offered seven situations, but
picking one changed nothing: the switch writes the exploration's world, and a
page changes with it only when it reads the world or its own `?state=`.
Kobble's own pages read neither the world nor `?state=` for most of them, and
Doodle's prototype showed hard-coded rows at `?state=`. How does the switch
offer only what works?

## Considered Options

- The factory checks each page's code for a world read.
- Doodle names which situations the page handles, and the factory offers those.
- Offer all of them and tell the team some do nothing.

## Decision Outcome

Chosen: the second, with what the factory can know itself.

- **One way in.** A prototype shows a situation from the world or from
  `?state=`, nothing else. Picking one also opens the page at `?state=<key>`
  when the page names it.
- **The factory notes a read.** The first `GET` of the world by a prototype
  marks the exploration as reading it (in memory, so a restart waits for the
  next poll). A prototype that reads the world offers every situation; one
  that reads only `?state=` offers the first and the ones named in its
  `states`; one that does neither shows no switch.
- **Fewer options.** `make_world` makes the everyday state and only the general
  ones Doodle names in `offer`; a blank world has only the everyday one.
- **Doodle looks.** After adding states it opens each, compares a screenshot
  with the everyday one, and fixes or drops (`drop_state`) one that looks the
  same. This is in its guide, not enforced by a check.

## Consequences

A company has to do nothing: the guide and the page ship with the core, and
explorations already made keep their states (a page that reads neither shows
no switch until Doodle names its states). The switch shows fewer options, so a
team that wants another general state asks Doodle for it.
