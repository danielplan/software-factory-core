# The states of a prototype

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what are a prototype's states, how does the team open each one, and when do sets of made-up data show beside them?

## What it does

A state is **a moment in using the feature that looks or behaves
differently**: the screen you are on, who you are there, what has just
happened. Data is only sometimes part of it
([decision 0102](../../decisions/0102-a-prototypes-states-are-the-moments-of-the-feature.md)).
A dark-mode button's states are First screen light, First screen dark, Look
menu open, Quick questions, Chat, Settings Appearance; no number of orders
changes it.

- **Doodle lists them** from the idea and the plan, in the team's words,
  usually 3 to 7, with the `prototype` tool's `states` action: `moments`, each
  a `name` and `opens`, an address in the running prototype
  (`/start?as=draft&state=dark`); the first is how it opens. They are kept on
  the prototype and with every version (`moments.ts`, `prototype-fields.ts`),
  so going back brings them back.
- **One row, "State", on the prototype's frame**: one click on a moment opens
  its address in the running prototype, at once; nothing restarts and no data
  is made again (`state-row.ts`, `prototype-state-row.tsx`).
- **Doodle builds the way in**, in the prototype only (reads `?state=`, skips
  a redirect, sets the look, fills in an answer); it never goes to the builder
  as product code. The builder takes the list as what to build and check
  (`from-a-prototype.md`, `check-feature`).
- **Sets of data are not states by default.** The project's own situations
  (`prototype.situations`) and the general ones (empty, busy, long values …)
  show, after the moments in the same row, only when Doodle names them in
  `data` of the `states` action (kept as the prototype's `states`) because the
  feature looks different with them, as a list or a dashboard does. This
  holds for a project with its own demo too. The page's own start (the first
  situation) comes with them, and one set alone is no choice.
- **Doodle opens every state before it says the prototype is ready** and
  compares them: one that cannot be opened is fixed, one that looks like
  another is taken out; a change that adds a screen or moves the feature sets
  the states again. This is in its guide (`exploration-states.md`); no check
  enforces it.
- A prototype made before keeps working: a state named only by `?state=` is a
  moment at that address, and the data sets it names are offered.

## Where it lives

The frame's row: `packages/dashboard/src/extensions/explorations/board/prototype-state-row.tsx`,
`state-row.ts` (what it offers), `shown-url.ts` (the address it opens) and
`situation-view.ts`; the moments: `packages/server/src/extensions/explorations/moments.ts`
and the `prototype` tool's `states` action; the data sets they sit beside:
[made-up worlds](prototype-states.md); Doodle's guide:
`packages/skills/guides/exploration-states.md`.

## Checked and not checked

Checked by tests: what the row offers (`state-row.test.ts`), the address a
moment opens (`shown-url.test.ts`), the moments Doodle sets and the versions
that keep them (`prototype-moments.test.ts`), the guides
(`exploration-states-guide.test.ts`). Checked once by hand on a seeded
board: the row shows one **State** row of the moments and no data sets.
Not checked: that a real Doodle lists, builds and opens the right moments
(it needs a live AI and a running prototype), and that each moment opens a
different screen.
