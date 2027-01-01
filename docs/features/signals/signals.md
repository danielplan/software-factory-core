# Signals

[Knowledge base](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: where do signals come from, how are they sorted, and what can the team do with one?

## What it does

A signal is one thing heard: a bug, an idea or a question, in the words of
whoever said it. Signals is the first stage of the work: it collects
everything not yet decided, from every source, in one place
([decision 0086](../../decisions/0086-one-page-per-stage.md)). Under the
title are a chip for each kind of source (tap one to see only the things
from it; no counts) with **Add interviews or notes**, the page's one blue
button, beside them. **Add interviews or notes** opens a popup that only throws things in:
tiles for an interview's audio, a video call, a document or a message, files
dropped on it or text pasted, and one button, **Let Sieve read**.
There is no sources tab and no setting for sources: every source is brought
in about every 30 minutes, or on **Sync now** for the live app.

A signal's source is a round icon in its colour (`--source-app`,
`--source-usage`, `--source-errors`, `--source-test`), its type a tinted pill
(`--type-bug`, `--type-request`, `--type-feedback`), and a picked row in a list
is `--picked` (`index.css`).

Signals come from:

- **The live app.** Kobble reads the app's export when the factory starts,
  every 30 minutes while it runs, and on **Sync now**. Each event becomes at
  most one signal, typed by its kind; its persona is the one whose customers
  include the event's anonymous customer. How the app offers the export and
  how it is connected: [the live export](../../built/live-export.md).
- **Tests.** What a persona finds while living a few days in the app: see
  [Testing](../testing/testing.md).
- **The feedback board.** In the factory that reads it, the posts other
  teams sent: see [the feedback board](../everywhere/feedback-board.md).
- **The board's Backlog.** Each open issue in the connected board's Backlog,
  or in no column (people open issues on the code host directly), is a
  signal from the source `backlog`, once, read from the board as the builder
  last read it (`backlog.ts`, a minute apart and before Sieve goes through
  them). An issue that leaves the Backlog another way takes its signal with
  it: moved to a column, it is fixed (`#N`); closed, dismissed. A card the
  builder got stuck on (it stays in Stuck on the Factory page), a card of an
  unfinished hand-off and an issue an exploration started from are not
  signals. What Sieve does with them: [Sieve](sieve.md).

- **Interviews and notes.** Raw material the team adds: an interview as
  audio, a video, a document or pasted text, which Sieve reads into separate
  signals from the source `interview` ([interviews](interviews.md)); a note
  is a team member's own words or an idea parked from an exploration (the
  source `note`; Doodle's park-an-idea tool writes one). A parked idea
  keeps its title, and the card **Fix** makes of it is named after it, unless
  an agreed plan has a title of its own.

- **Kobble's own errors**, only in the project that is Kobble's repository
  ([its page](kobbles-errors.md)).

While nothing ever came in, Signals shows its
[empty page](../../design/patterns/empty.md): **Add** (audio, video, a document,
text), and under it **Send Mimic in** (to Testing) and **Connect the live
app**. Once everything is sorted it says only **All quiet**, with the signals
already handled to read when the live app is connected. Personas in a test
show in its place before launch.

## Sorting

[**Sieve**](sieve.md), the sorter, makes [tickets](sieve.md) of the signals
by itself, ten minutes after the last new one, or on **Start now**
([by itself](sieve-by-itself.md)).
A signal also carries the **version** it was seen on, where its source knows
it; without one it is empty (a persona test records the newest release in the
code it ran on). A rule in code also says where a signal already
is (`packages/core/src/kobble/already.ts`): an open exploration that covers at
least half of its content words, or a fixed signal that says nearly the same.

## What the team does with one signal

A signal's own address (`/signals/<id>`) shows the list with the one picked
beside it.

- **On a ticket of Sieve's:** a signal that an open ticket holds sends the
  ticket, whether by **Fix**, **Explore** or Sprocket, exactly as the
  [ticket's own button](sieve.md) does: all its signals go along, and no
  second card is made. A ticket not on the board yet is written there first;
  while the board does not answer, sending is refused with why.
  When Sieve found an open card about the same thing, the signals are added to
  that card, which stays where it is; Kobble then says "added to", never "in
  To do". One that waits in To do is held when [a newer
  decision overtook](../factory/cards/overtaken-cards.md)
  what is added. Sprocket also names the other signals that went along.
- **Fix:** hands it off at once: a card in To do on the team's board, through
  the `tasks` slot, with a bug's **How to reproduce** when a test recorded it
  ([testing](../testing/testing.md)) and the signal's id in a hidden mark. No plan is
  made: Bolt plans when building. A card is made once. The signal goes with
  it, and the row then shows its column. What only Kobble can fix waits in
  Backlog instead, reported to Kobble
  ([ready cards](../factory/cards/ready-cards.md#when-it-is-kobbles)), and
  Fix's message says that it waits there and why, as Sprocket does. A signal
  that is a Backlog issue gets no new card: the issue itself moves to To do,
  labelled a bug when the signal is one.
- **Explore:** added to the exploration the check found, or a new open one,
  through Explorations' `ideas` plug. A new one from a Backlog issue starts
  from that issue, which stays in Backlog until the hand-off fills it in.
- **Dismiss:** asks why.

Sprocket can also send a signal on, to the builder or to Doodle.

## Rules that must hold

- Signals stay on the computer that read them: the factory's `.gitignore`
  names `kobble/signals/`. Each computer reads the live app for itself and
  keeps where it got to in `factory/kobble/signals/.sync.json`.
- The export is anonymised on the app's server: a customer is an id, never a
  name.
- Only Signals reads and writes the `signals` records; others use its plug.

## Where it lives

| Part             | Where                                                                                                                                                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension    | `packages/server/src/extensions/signals/`: `sync.ts` and `live-source.ts` (the live app), `backlog.ts` (the Backlog), `actions.ts` (Fix, Explore, Dismiss), `send.ts` (one signal to the builder or Doodle, by its ticket when it has one), `sorter.ts` and `sieve-*.ts` (Sieve), `interviews.ts` (interviews), `index.ts` (its plug) |
| Sieve's things   | `packages/core/src/kobble/sorting.ts` (`signals/.sorting.json`; its shape in `schemas.ts`)                                                                                                                                                                                                                                            |
| Taking events in | `packages/core/src/kobble/take-in.ts`, `packages/core/src/kobble/live.ts` (the export's schema)                                                                                                                                                                                                                                       |
| The page         | `packages/dashboard/src/extensions/signals/` (`sieve-*.tsx`, `new-stack.tsx`: the stack of new signals and the tickets)                                                                                                                                                                                                               |

## Checked and not checked

Checked by tests: the sync, taking events in, the "already" check, Fix,
Explore and Dismiss (`signals.test.ts`), a signal on a ticket sending the
ticket (`send-ticket-signal.test.ts`), and the Backlog's issues becoming
signals and leaving them (`backlog-signals.test.ts`). Sieve's own tests are
on [its page](sieve.md).
