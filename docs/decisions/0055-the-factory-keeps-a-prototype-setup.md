---
status: accepted
date: 2026-12-07
decision-makers: the maintainer
---

# The factory makes and keeps a prototype setup for each product

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype is only useful when the team lands on the change and can try it
at once. In Coval's X-2 it opened on the sign-in page, the board's frame
stayed empty (the app forbids being framed), the demo business did not have
the part the change was about (Quotes), and the change sat behind a click.
Each was fixed by hand for that one prototype, and the next one would have
started from the same thin demo again.

What a prototype needs to start well was nobody's job: the start command is
worked out once by Tinker (or written by the team and then never touched),
the demo data lives wherever the product put it, and what Tinker adds for
one prototype stays in that prototype's copy.

## Considered Options

- Leave it to each prototype: Tinker sets up what is missing, every time.
- A setup the team writes once; the factory only uses it.
- A prototype setup the factory makes at setup and keeps working.

## Decision Outcome

Chosen: the factory makes and keeps a prototype setup, for every product,
Kobble's own included. It is standard: no team has to ask for it.

- **What it is.** Per product: the start command (as today), a **demo
  starting point** kept in the product's code (every part of the app set
  up, with made-up data that says so, and a made-up person signed in), and
  the **check** that it still does what the board needs.
- **The check.** The board opens a prototype on the page the change is on,
  with no cookies of its own, in a frame of another address. So: it opens
  signed in on every page (no sign-in page on the way), it may be shown in
  the board's frame (a "never in a frame" rule is left out, for prototypes
  only), and the page has what the change needs. The first two are asked
  of the page itself (`inTheWay`); the third is Tinker's.
- **Made at setup.** Setting up the factory gets a step for prototypes:
  Tinker works the setup out from the project, the factory runs the check,
  and only a setup that passes is kept. The project's own start command,
  when it has one, is the starting point.
- **Kept by the factory.**
  1. Every start runs the check; when it fails, Tinker repairs the kept
     setup, once for everyone, not the one prototype.
  2. What Tinker adds for a prototype (a part set up, made-up rows) goes
     into the kept demo with that version, so the build carries it and
     the next prototype starts with it.
  3. When a merged card adds a part of the app, the factory adds it to the
     demo with a small upkeep card.
  4. The factory keeps the whole setup, also one the team wrote (Coval's):
     its changes go through a pull request like any other.
- **Opens on the change.** A change behind a click (a form, a dialog, a
  tab) opens by itself when its page loads; `Opens at:` names the page.
- **Kobble's own factory too.** Its demo is `examples/acme`, its start
  `scripts/kobble-prototype.mjs`: the same check and the same upkeep.

### Consequences

- Good, because a prototype opens on the change, signed in, with data,
  in the board, without anyone looking for it.
- Good, because what one prototype needed is there for the next.
- Good, because a broken setup shows as one line on the prototype and is
  repaired once.
- Bad, because the product's code carries a demo that must follow the app;
  the upkeep cards cost builder runs.
- Bad, because the factory now changes a start command the team wrote;
  only through pull requests, which the team sees.

## More Information

- The check: `inTheWay` in `packages/server/src/prototypes/in-the-way.ts`, run
  before a version is photographed.
- Tinker's rules: `packages/skills/guides/prototype-start.md` and the
  explore skill's step 7.
- Changes the rule in `docs/reference/features/prototypes.md` that a start
  written by the team is never changed (`"by": "tinker"` marks Tinker's).
