# Sieve

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does Sieve go through what waits, what does it make of it, and what can the team do with a ticket?

## What it does

Signals is a **backlog of tickets**. A ticket is a title and free text in
markdown, with what people said below it, in a group. Sieve, the sorter
kobold, turns what waits into tickets when somebody presses **Go through
them**, never on its own, except that an interview just read is gone through
at once ([decision 0052](../../decisions/0052-sieve-goes-through-them-when-asked.md)).
It says what should be true and why, never how to build it.

Sieve is an open agent: a goal and tools, no fixed steps
([why](../../explanation/agents-as-a-core-and-texts.md),
[decision 0921](../../decisions/0921-sieve-is-an-open-agent.md)).

## Its files and tools

Its files ship in `packages/skills/sieve/`: `SKILL.md` (the goal),
`docs/` (`tickets.md`, `interviews.md`, `already-known.md`, `our-way.md`)
and `tools.md`. A project's `factory/sieve/` replaces a file of the same name
and adds new ones; an upgrade never touches it. `docs/our-way.md` is the
project's: when somebody corrects the same thing twice, Sieve adds a line
there. The **Sieve** button on the page shows these files, the tools and what
happened last time. It is for reading only: a team changes how Sieve works by
changing the files.

The tools (`sieve-mcp.ts`) are served to the run the way Doodle's board tools
are: list signals, list tickets, read, take out a signal, search, write
ticket, put away, remember. Sieve reads the product and changes nothing in it.
There is no tool to hand off, explore or dismiss.

## Promises the tools keep, whatever the files say

- What people said is never changed. A quote taken out of a text must really
  be in it (spaces and line breaks aside).
- No signal is lost: it is on one ticket, put away with a reason, or still
  waiting.
- A ticket only Sieve wrote may be rewritten, renamed, joined, split or
  moved. Once a person has edited it or put it in Next, Sieve only adds
  signals and offers other changes as a **Yes / No** suggestion.
- Nothing is put away without a reason, and it can be brought back.
- A clear way out names where it was agreed, or is refused.
- What people said never goes to the board.

Each signal is saved as it is placed. After **Stop**, a crash or a restart,
what is sorted stays and the rest waits. One round at a time; a run has 20
minutes.

## The way out

Each ticket says how it leaves: **clear** (it breaks something agreed: handed
off), **easy** (one obvious answer: **Yes, do it**) or **open** (two good
answers: **Explore**).

## A clear bug waits for Hand off

Nothing leaves Signals without a person
([decision 1025](../../decisions/1025-nothing-leaves-signals-without-a-person.md)).
Sieve tries bugs out by itself, which changes nothing in the product. A ticket
is **ready** when code says so (`ready.ts`): a clear bug that names where it was
agreed, the try-out has **seen** it, it is on the board, no card or exploration
is about it, and it was never taken back. A ticket somebody edited or put in
Next can be ready too.

The ready ones are one row, "3 bugs seen, ready to fix", with one **Hand off**
for all of them, only when there is at least one. It takes the bugs it shows
when pressed. Opened, it shows each bug, where what it breaks was agreed and its
own **Hand off**; a tap on a bug opens its ticket, with what the try-out saw.
The tickets stay in their groups too. A clear one that is not ready says why on
its row.

A bug that went to the factory by itself, before this, keeps its label
`auto-fix` and has **Take back** under **Handed off and finished**, while nobody
has started on the card. Taken back, it is a normal ticket with its own Hand
off, never in the ready row.

A bug is **recurring** when a finished card fixed it and it is seen again in a
released version that holds the fix (`recurring.ts` checks the versions; a
report from an older one does not count). Ticket and card say so with the
earlier cards, the card asks Bolt to say first why the last fix did not hold,
and it gets the label `recurring` when it is handed off.

## The page

- Head: the title, **Sieve** and **Add**; below it the source chips.
- What waits is one stack ("7 new signals and 1 interview") with **Go
  through them**. While Sieve works it is one slim row: what it does now,
  "3 of 8", **Stop**, a thin line. Afterwards one line says what came of it,
  with **What went where**, where each line can be moved to another ticket
  or back to waiting.
- Then the ready row (see above).
- **Next** is the team's own plan, at the top, with **Hand off N clear ones**
  when it holds more than one. Then the groups, each with a name, an icon in
  its own colour and a count.
- A ticket is one row: its kind, title, one line, one button and dismiss. It
  opens in place: the text, **What people said** with source and version,
  and the buttons with **Do this next** or **Not now**. It can be edited
  (title, text, group) and dragged into Next, between groups and into
  another order; without a mouse, **Alt** with the arrow keys reorders.
- **Handed off and finished** is folded at the end, with **Put back** where
  that is still possible.

## Tickets on the board

A ticket is an issue on the team's board: see
[Sieve's tickets on the board](sieve-board.md).

## Buttons

- **Hand off** / **Yes, do it** move the ticket to To do with its text; no
  plan is made. Bolt plans when building starts
  ([decision 0921](../../decisions/0921-sieve-is-an-open-agent.md)).
  **Add to #N** adds the signals to an open card as a comment.
- **Explore** starts an exploration from it.
- **Dismiss** closes the ticket with the reason. Heard again later, it comes
  back saying when it was dismissed.

A new bug is [tried out](sieve-try-out.md) in a copy.

## Issues from the Backlog

A signal from the board's Backlog is an issue: see
[Sieve and the Backlog](sieve-backlog.md).

## Where it lives

`packages/server/src/extensions/signals/`: `sorter.ts`, `sieve-run.ts`,
`sieve-round.ts`, `sieve-mcp.ts` and `sieve-*.ts` (the tools), `sieve-folder.ts`,
`tickets.ts` and `ticket-text.ts` (the board), `ready.ts`, `recurring.ts`,
`arrange.ts`, `proposals.ts`;
the records `packages/core/src/kobble/sorting.ts` and `sort-schemas.ts`
(`signals/.sorting.json`); the page
`packages/dashboard/src/extensions/signals/`.

## Checked and not checked

Checked by tests: the run and the tools' refusals, tickets on a pretend board,
another computer's tickets, arranging, proposals, the buttons, what is ready,
taking back, recurring and the page's words. A round with the real AI over 40
made-up signals and a long interview was not clearly worse than the earlier
sorting. Not checked: how well Sieve judges a real team's signals.
