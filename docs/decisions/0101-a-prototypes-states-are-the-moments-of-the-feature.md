---
status: accepted
date: 2026-12-16
decision-makers: the maintainer
---

# A prototype's states are the moments of the feature, not sets of made-up data

[Knowledge base](../index.md) · [Decisions](index.md)

Replaces the parts of
[0090: Every exploration has a made-up world, made from the product's data and general states](0090-every-exploration-has-a-world-made-from-general-states.md)
and
[0095: A situation is offered only when the page shows it](0095-a-situation-is-offered-only-when-the-page-shows-it.md)
that treat states as data. What they say about the world itself (how it is
made, shared and switched) stands.

## Context and Problem Statement

The team asked to see a feature in its different states and got the same page
with different rows behind it. A dark-mode button on the onboarding screens
and in Settings offered "First visit, Ordinary day, Busy week": no number of
orders changes a button. The options came from the project's own situations
(shown for every prototype, whatever the feature), they changed a page the
prototype did not open on, and a pick started the whole demo again (80
seconds). Doodle could not do better: nothing in the prototype read the
`?state=` its note told it to use. Three cards (#500/#507, #580, #624) made the
switch between sets of data better; the switch was the wrong thing to improve.

## Considered Options

- Hide the sets of data that a page does not show. The team still cannot see
  the feature's states.
- Make better general sets of data. Data is only sometimes part of a state.
- A state is a moment in using the feature that Doodle lists and builds the
  way in to; sets of data are offered only when Doodle names them.

## Decision Outcome

Chosen: the last one.

- **A state is a moment**: which screen you are on, who you are there and
  what has just happened. Doodle lists them from the idea and the plan, in the
  team's words, usually 3 to 7, only where the feature looks or behaves
  differently.
- **Each is an address in the running prototype** (`moments`: a name and
  `opens`, set with the `prototype` tool's `states` action, kept with every
  version). One click opens exactly that moment; nothing restarts and no data
  is made again.
- **Doodle builds the way in**, in the prototype only (it reads `?state=`,
  skips a redirect, sets the look, fills in an answer). That is throwaway code
  and never goes to the builder as product code. The builder still gets the
  list of states as what to build and check.
- **Sets of data are not states by default.** The project's own situations
  and the general ones show only when Doodle names them (`data` of the
  `states` action, kept as the prototype's `states`) because the feature
  looks different with them. This holds for a project with its own demo as
  well; whether the page reads the world no longer offers all of them.
- **One row, "State"**: the moments, then the data sets named. A state named
  only by `?state=`, from before moments, stays a moment at that address.
- **Doodle opens every state before it says the prototype is ready** and
  compares them: one that cannot be opened is fixed, one that looks like
  another is taken out. A change that adds a screen or moves the feature sets
  the states again. This is in its guide (`exploration-states.md`); nothing
  checks it.

## Consequences

A company has to do nothing: the guides, the tool and the page ship with the
core, and explorations made before keep their states (as moments at
`?state=`, or as the data sets they name). A project's `prototype.situations`
stay in its `factory.json` and are offered only when Doodle names them. A
prototype with no moments and no data named shows no row.
