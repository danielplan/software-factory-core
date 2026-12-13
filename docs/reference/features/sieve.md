# Sieve

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does Sieve go through the new signals, and what does the team do with each thing it makes of them?

## What it does

Sieve is the kobold that sorts the new [signals](signals.md) when the team
asks, and the page it makes of them: things to hand off, to explore first or
for later, with Done under them.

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
on the board now, Added to #N, Moved into #N for issues, Exploration X-n,
or Dismissed), with links; it keeps the last 30.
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

## Issues from the Backlog

A signal from the board's Backlog is an issue
([decision 0078](../../decisions/0078-backlog-issues-are-signals.md)): its
row says "Backlog · #N" (a link to the issue), the issue's title as what
was said and its text under it. A thing with issues in it acts on the
issues themselves:

- **Hand off** moves the issue to To do with Bolt's plan as its agreed
  plan, and makes no new card. With several issues in one thing, the oldest
  is the card; the others are closed with the comment "Moved into #N", and
  the thing's other signals go to the card as a comment.
- **Add to #N** adds the signals to the open card as a comment and closes
  the issues with "Moved into #N".
- **Explore** starts the exploration from the oldest issue (handing the
  exploration off fills that issue in); the issue stays in Backlog.
- **Later** leaves the issue in Backlog.
- **Dismiss** closes the issue as not planned with one line: "Dismissed by
  Sieve: <the thing's line>".

A board that cannot close an issue leaves it open: the signal is handled in
Kobble only. The open cards Sieve is given leave out the Backlog's issues,
which are signals themselves.

## Where it lives

`packages/server/src/extensions/signals/`: `sort.ts` and `sorter.ts` (going
through them, the things and what is done with them), `issue-acts.ts` (the
buttons on issues), `backlog.ts` (the Backlog read in); the page
`packages/dashboard/src/extensions/signals/` (`sieve-*.tsx`); the guide
`packages/skills/guides/sorter.md`.

## Checked and not checked

Checked by tests: Sieve going through them, Bolt's plans, the menu and a
thing's buttons (`sort.test.ts`), and the buttons on issues
(`backlog-buttons.test.ts`). Not checked: how well Sieve groups and judges
real signals; that rests on its guide.
