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
- **The factory holds it, the guide alone did not.** A first real try showed
  Doodle set 2 states of the 6 its guide names, called the prototype ready
  without opening every screen, and left a state opening another moment than
  its name (a look saved on the demo account). So the factory opens every
  state itself (`state-check.ts`): each address in a fresh browser, one
  picture of each, then the first again after the others. Doodle gets the
  pictures to compare with the names (the `prototype` tool's `check` action,
  and at the end of its turn). A state that does not open, two that look the
  same, or a first that opens another way the second time are refused, each
  saying which; Doodle is sent back with them as its next turn, twice at
  most (`states-held.ts`). The prototype is not told as ready meanwhile; after
  the second round it says on its card what is not right. With no browser to
  open them in, nothing is refused. Pictures that differ but do not show the
  moment their name promises are for Doodle's eyes: the factory has none.
- **Each screen the plan names has a state or a reason.** Doodle gives
  `screens` (the plan's UI/UX screens) with the states; each has a moment
  that shows it (`screen`) or a line in `leftOut` with why, shown on the
  prototype. The `states` action is refused, naming the screens missing.
- **Doodle switches data with its tool** (`situation`, as the frame's switch
  does), never by running the project's reset command, which stops the
  prototype's servers.
- A change that adds a screen or moves the feature sets the states again, and
  they are checked again.

## Consequences

A company has to do nothing: the guides, the tool and the page ship with the
core, and explorations made before keep their states (as moments at
`?state=`, or as the data sets they name). A project's `prototype.situations`
stay in its `factory.json` and are offered only when Doodle names them. A
prototype with no moments and no data named shows no row.
