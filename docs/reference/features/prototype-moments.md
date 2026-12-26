# The addresses on a running-app card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what are a running-app card's addresses, how does the team open each one, and when is the app ready?

## What it does

A card that runs the app lists **addresses**, each a plain name and a place in
the running app: a moment in using the feature that looks or behaves
differently (Most days, Sold out, First visit). There is no other list of
states, and no lanes or variants
([decision 0985](../../decisions/0985-explore-is-one-open-talk.md)).

- Doodle sets them with `run_app`, addresses: at most 8, whole, whenever a
  screen is added or moves (`addresses.ts`). The first is how the card opens.
  They are kept with the card and with every version, so going back brings them
  back. Each may have an icon (from a small set) and a line on what is in it,
  which [full screen](full-screen.md) shows.
- On the card they are one row, **Show**: a tap opens the address at once;
  nothing restarts and no data is made again (`card-app.tsx`,
  `card-app-picks.ts`).
- Doodle builds the way in (reads `?day=`, skips a redirect, fills in an
  answer) in the copy only; it never goes to the builder as product code.
- **The factory opens every address** before the app is called ready
  (`state-check.ts`): each in a fresh browser, one picture of each, and the
  first again after the others. Doodle reads the pictures with `run_app`, check,
  and the factory runs the same check when its turn ends (`states-held.ts`). An
  address that does not open, two that look the same, or a first that opens
  another way the second time is refused, naming it; Doodle is sent back with
  it, twice at most, and then the card says what is not right. With no browser,
  nothing is refused. Pictures are taken with motion held still, so nobody
  changes a page for them.
- The builder takes the states a card names as the full list of what to build
  and check (the screens pages of `build` and `try-it`).
- A board made before shows its prototype's states as it did.

## Where it lives

`packages/server/src/extensions/explorations/`: `run-app-tool.ts`,
`run-app-acts.ts`, `addresses.ts`, `state-check.ts`, `states-held.ts`; the
page: `packages/dashboard/src/extensions/explorations/board/card-app.tsx`;
Doodle's page on it: `packages/skills/doodle/docs/in-kobble.md`.

## Checked and not checked

Checked by tests: the addresses (`running-app-card.test.ts`, `card-app.test.ts`),
what the check sees (`state-check.test.ts`) and when Doodle is sent back
(`prototype-states-ready.test.ts`, `doodle-sent-back.test.ts`). Not checked by a
test: that each address opens the moment its name says; the team tries it.
