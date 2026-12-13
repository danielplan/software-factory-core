# Signals

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: where do signals come from, how are they sorted, and what can the team do with one?

## What it does

A signal is one thing heard: a bug, an idea or a question, in the words of
whoever said it. The Signals page (`/signals`) lists them in one list, each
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
- **The board's Backlog.** Each open issue in the connected board's Backlog,
  or in no column (people open issues on the code host directly), is a
  signal from the source `backlog`, once, read from the board as the builder
  last read it (`backlog.ts`, a minute apart and before Sieve goes through
  them). An issue that leaves the Backlog another way takes its signal with
  it: moved to a column, it is fixed (`#N`); closed, dismissed. A card the
  builder got stuck on (it stays in Stuck on the Factory page), a card of an
  unfinished hand-off and an issue an exploration started from are not
  signals. What Sieve does with them: [Sieve](sieve.md).

Before launch, the empty Signals page sends the team to Personas, where the
first signals come from.

## Sorting

Each new signal goes through the **"already" check**
(`packages/core/src/kobble/already.ts`), a plain rule: an open exploration
that covers at least half of the signal's content words, or a fixed signal
that says nearly the same (never the signal's own issue, for one from the
Backlog). The row then says where it already is.

[**Sieve**](sieve.md), the sorter, goes through them when the team asks
([decisions 0051](../../decisions/0051-sieve-suggests-how-to-sort-the-signals.md)
and [0052](../../decisions/0052-sieve-goes-through-them-when-asked.md)). It
never goes through them on its own.

## What the team does with one signal

A signal's own address (`/signals/<id>`), and the feedback board's posts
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

| Part             | Where                                                                                                                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension    | `packages/server/src/extensions/signals/`: `sync.ts` and `live-source.ts` (the live app), `backlog.ts` (the Backlog), `actions.ts` (Fix, Explore, Dismiss), `fix-plan.ts` (Bolt's plan), `sort.ts` and `sorter.ts` (Sieve), `index.ts` (its plug) |
| Sieve's things   | `packages/core/src/kobble/sorting.ts` (`signals/.sorting.json`; its shape in `schemas.ts`)                                                                                                                                                        |
| Taking events in | `packages/core/src/kobble/take-in.ts`, `packages/core/src/kobble/live.ts` (the export's schema)                                                                                                                                                   |
| The page         | `packages/dashboard/src/extensions/signals/` (`sieve-*.tsx`: the list and Sieve's things)                                                                                                                                                         |

## Checked and not checked

Checked by tests: the sync, taking events in, the "already" check, Fix,
Explore and Dismiss (`signals.test.ts`), and the Backlog's issues becoming
signals and leaving them (`backlog-signals.test.ts`). Sieve's own tests are
on [its page](sieve.md).
