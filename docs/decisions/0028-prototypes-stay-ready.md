---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# The prototypes of open explorations stay ready

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype was started when someone opened it, or when Doodle needed it,
and **Open** stopped every other one (one at a time). A project's start
command can take minutes (installing packages, building caches), so the
team waited for it again and again: after opening another prototype, after
the factory restarted, after Tinker changed one that had been stopped. When
a start failed, the card and Doodle only said that it does not start, while
the start's own output had the reason in a line. How do prototypes stay
ready, without overloading a computer, and say why when they do not start?

## Considered Options

- Keep one at a time, and start sooner.
- Keep every prototype running until the factory stops.
- Keep the prototypes of open explorations running, a few at once, the most
  recently used first, and start them again after a restart.

## Decision Outcome

Chosen: the open explorations' prototypes stay ready, a few at once.

- A prototype keeps running once it is made, changed or opened, while its
  exploration is open; opening one never stops another.
- **At most a few run at once** (Settings › Prototypes, "Prototypes running
  at once", 3): when another starts, the one used longest ago stops, never
  one Tinker is at work on or a persona is testing. One nobody opened or
  changed for a day stops too ("Stop an unused prototype after", 24 hours;
  0 never). Both are each computer's own (`settings/prototypes.env`): one
  computer runs more than another.
- It stops once its exploration is handed off, dropped or kept for later,
  and with the factory.
- **After a restart**, the open explorations' prototypes used most recently
  on this computer start again by themselves, within that number, in the
  background. When each was last used is kept beside its copy
  (`<copy>.used`), outside the project, so nothing new is shared in git.
- One that crashed after it had come up is started again, once.
- **A start that fails says why**: its last 40 lines are kept, and the first
  line that says what went wrong is its reason. The card says
  **Starting…**, **Ready** or **Doesn't start:** with the reason, **Show
  more** and **Try again**; Doodle reads the reason and the last lines at
  each turn and says in plain words what is wrong, and Tinker gets them when
  asked to change a prototype that does not start.

### Consequences

- Good, because the team rarely waits for a prototype: the ones they use
  are running when they come back, also after a restart.
- Good, because a start that fails is explained where the team looks, and
  Doodle can have Tinker fix it.
- Bad, because a computer runs up to three prototypes (and what they start)
  while explorations are open; the setting lowers it.
- Neutral: prototypes no longer stop one another when opened; a project
  whose prototypes cannot run side by side (one fixed port) sets the number
  to 1.

## More Information

[Prototypes](../reference/features/prototypes.md), `keeper.ts` and
`running-settings.ts` in the explorations extension, `start-errors.ts` in
`packages/server/src/prototypes/`.
