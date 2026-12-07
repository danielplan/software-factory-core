# Signals

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: where do signals come from, how are they sorted, and what can the team do with one?

## What it does

A signal is one thing heard: a bug, an idea or a question, in the words of
whoever said it. The Signals page (`#signals`) lists them in one list, each
with its source and type.

Signals come from:

- **The live app.** Kobble reads the app's export when the factory starts,
  every 30 minutes while it runs, and on **Sync now**. Each event becomes at
  most one signal, typed by its kind; its persona is the one whose customers
  include the event's anonymous customer. How the app offers the export and
  how it is connected: [the live export](../live-export.md).
- **Tests.** What a persona finds while living a few days in the app: see
  [Testing](testing.md).
- **The feedback board.** In the factory that reads it, the posts other
  teams sent: see [the feedback board](feedback-board.md).

Before launch, the empty Signals page sends the team to Personas, where the
first signals come from.

## Sorting

Each new signal goes through the **"already" check**
(`packages/core/src/kobble/already.ts`), a plain rule: an open exploration
that covers at least half of the signal's content words, or a fixed signal
that says nearly the same. The row then says where it already is.

**Sieve**, the sorter, goes through them when the team asks
([decisions 0051](../../decisions/0051-sieve-suggests-how-to-sort-the-signals.md)
and [0052](../../decisions/0052-sieve-goes-through-them-when-asked.md);
`packages/server/src/extensions/signals/sort.ts` and `sorter.ts`, guide
`packages/skills/guides/sorter.md`). It never goes through them on its own.

## The page

The new signals are a plain list: each with the persona's face, their
name and the signal's type, what they said, and where it happened. The
list's top row is Sieve: "Sieve can go through these and say what to do
with each.", with **Go through them**. While it reads them it says
"Sieve is reading them", with three dots.

Sieve reads all the new signals, with where a test found each, the **open
cards** on the board (as the builder last read them), the open
explorations and the signals handled before, read-only. It puts together
what one change answers into **things**, the most urgent first, each of
one kind:

- **Hand off**: clear enough to build, one good answer. Before the things
  are shown, Bolt makes its quick plan for each (`fix-plan.ts`, three at a
  time), kept with the thing. When an open card is the same thing, Sieve
  names it and there is no new plan.
- **Explore first**: more than one good answer; its line is the open
  question to decide ("To decide: …").
- **Later**: worth keeping, not now.

Then Sieve says "I found N things in M signals." (adding "The ones to hand
off have a plan from Bolt." when there is one), and each thing is a card: its kind, its title, its
line, the signals as quotes (type and step), whose test it was, the ⋯ menu
and one button, dark on the first thing only:

- **Hand off** makes the card in To do with Bolt's plan as its agreed
  plan, at once, with every signal's mark. **Add to #N** (the open card
  it is the same as) adds the signals and their marks to that card as a
  comment instead. Either way the signals go to that card.
- **Explore** puts them all into one exploration (the open one Sieve
  named, else a new one named after the thing) and opens it, so Doodle
  starts from the signals.
- Later has no button.
- The **⋯ menu** moves the thing to another kind (Hand off, Explore, Keep
  for later), or **Dismiss**. Moved to Hand off, Bolt plans it then
  ("Bolt is planning it…"); kept for later, it goes last.

A thing done leaves, and **Done**, under the things, has a row for each
(the last first): its title and where it went (Card #N with its column
on the board now, Added to
#N, Exploration X-n, or Dismissed), with links; it keeps the last 30.
A signal handled elsewhere leaves its thing.

Signals that come in after that wait in a box above the things ("2 new
since Sieve went through them", **Go through them**). Sieve reads only
those, given the things on the page: it adds a signal to a thing there,
which shows **+1 new** and marks the quote new (a hand-off's plan is made
again with it), or makes a new thing in its place in the order, and says
where it put them. The things, what was moved and Done stay. A run that
fails keeps what there was and says why.

What Sieve made of them is kept on this computer beside the signals
(`signals/.sorting.json`); a file in an earlier shape reads as never gone
through. Sieve is shown at work only while it goes through them. It also
matches the feedback board's posts to personas.

## What the team does with one signal

A signal's own address (`#signals/<id>`), and the feedback board's posts
(the filter above the list), show the list with the one picked beside it.

- **Fix:** first a popup where Bolt, the builder, takes a quick read-only
  look at the code (`fix-plan.ts`, guide `packages/skills/guides/fix-plan.md`)
  and says what it would do: what happens, the likely cause, what it would
  change, how we will know. **Looks right** makes a card on the team's
  board, in To do, through the `tasks` slot, with that plan as the card's
  agreed plan (so the builder does not plan again), a bug's **How to
  reproduce** when a test recorded it ([testing](testing.md)), and the
  signal's id in a hidden mark; **Change** asks Bolt to change the plan; **Cancel** makes
  nothing. A card is made once: a second Fix while the first is still being
  made is refused. The signal goes with the card, and the row then shows
  its column.
- **Explore:** added to the exploration the check found, or a new one that
  waits, through Explorations' `ideas` plug.
- **Dismiss.**

Sprocket can also send a signal on, to the builder or to Doodle.

## Rules that must hold

- Signals stay on the computer that read them: the factory's `.gitignore`
  names `kobble/signals/`. Each computer reads the live app for itself and
  keeps where it got to in `factory/kobble/signals/.sync.json`.
- The export is anonymised on the app's server: a customer is an id, never a
  name.
- Only Signals reads and writes the `signals` records; others use its plug.

## Where it lives

| Part             | Where                                                                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension    | `packages/server/src/extensions/signals/`: `sync.ts` and `live-source.ts` (the live app), `actions.ts` (Fix, Explore, Dismiss), `fix-plan.ts` (Bolt's plan), `sort.ts` and `sorter.ts` (Sieve), `index.ts` (its plug) |
| Sieve's things   | `packages/core/src/kobble/sorting.ts` (`signals/.sorting.json`; its shape in `schemas.ts`)                                                                                                                            |
| Taking events in | `packages/core/src/kobble/take-in.ts`, `packages/core/src/kobble/live.ts` (the export's schema)                                                                                                                       |
| The page         | `packages/dashboard/src/extensions/signals/` (`sieve-*.tsx`: the list and Sieve's things)                                                                                                                             |

## Checked and not checked

Checked by tests: the sync, taking events in, the "already" check, Fix,
Explore and Dismiss (`signals.test.ts`), and Sieve going through them,
Bolt's plans, the menu and a thing's buttons (`sort.test.ts`). Not
checked: how well Sieve groups and judges real signals; that rests on its
guide.
