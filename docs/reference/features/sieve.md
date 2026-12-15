# Sieve

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does Sieve go through the new signals, and what does the team do with each thing it makes of them?

## What it does

Sieve is the kobold that sorts the new [signals](signals.md) when the team
asks, and the page it makes of them: things to hand off or explore first,
with Done under them. It also reads [interviews](interviews.md).

**Sieve**, the sorter, goes through them when the team asks
([decisions 0051](../../decisions/0051-sieve-suggests-how-to-sort-the-signals.md)
and [0052](../../decisions/0052-sieve-goes-through-them-when-asked.md);
`packages/server/src/extensions/signals/sort.ts` and `sorter.ts`, guide
`packages/skills/guides/sorter.md`). It never goes through them on its own,
except that an interview just read is gone through at once, so what was said
shows grouped.

## The page

Signals is one page ([decision 0086](../../decisions/0086-one-page-per-stage.md)),
calm: no counts above the filters, no pulsing dots. Directly
under the title are a chip for each kind of source (tapping one shows only
the things from it) with **Add interviews or notes**, the page's one blue
button, beside them. The new signals are **one stack**, never a list: a card
with two more peeking out behind it, and in it Sieve's face, "7 new signals"
(the real count), the sources as small round icons and a blue **Go through
them**. While Sieve reads, the pile shuffles, a soft light sweeps over the
front card and the count gives way to "Sieve is reading…" (see
[motion](../design-motion.md)). Sieve's face is only in the stack. An
interview being brought in is a row at the top ("Being transcribed on this
computer…", "Sieve is reading it…", or why it failed).

Sieve reads all the new signals, with where a test found each, the **open
cards** on the board (as the builder last read them), the open
explorations, the signals handled before and the things the team dismissed
before, read-only. It puts together what one change answers into **things**,
the most urgent first. Each has a **kind of request** (bug, wish or
feedback), the **area** of the product it is about, and one of two ways on:

- **Hand off**: clear enough to build, one good answer. Before the things
  are shown, Bolt makes its quick plan for each (`fix-plan.ts`, three at a
  time), kept with the thing. When an open card is the same thing, Sieve
  names it and there is no new plan.
- **Explore first**: more than one good answer; opened, it shows who said it
  (their faces) and how many they are.

There is no Later: what cannot be decided now is a question to explore, and
what is not wanted is dismissed. An earlier Sieve file with a thing kept
for later reads as Explore first.

Then each thing is a small card of its own, in one of two folding groups,
**Ready to hand off** (Bolt has a plan for them, or is making one) and **To
explore**; a group with no card does not show. A card shows its source's
icon, its title, its kind of request and, under it, where it came from and,
when more than one person said it, how many. Tapping the card opens it in place: for a thing
with a plan, Bolt's plan as short lines (what happens, why, what changes,
how we check it; "Already on #N" when an open card is the same thing); for a
thing to explore, the faces of the people who said it with their count; then
the signals as quotes (type and step), Sieve's proposals, and the buttons.
The quick actions are on the card itself ([the card](sieve-rows.md)):

- **Hand off** makes the card in To do with Bolt's plan as its agreed
  plan, at once, with every signal's mark. **Add to #N** (the open card
  it is the same as) adds the signals and their marks to that card as a
  comment instead. Either way the signals go to that card. A card made of
  an interview's signals carries Sieve's one-line summary and "from an
  interview", never the person's words, name or the interview's title.
- **Explore** (on any thing, whichever way Sieve judged it) puts them all
  into one exploration (the open one Sieve named, else a new one named
  after the thing) and opens it, so Doodle starts from the signals.
- The **⋯ menu** moves the thing to the other way on (Hand off, Explore),
  or **Dismiss**. Moved to Hand off, Bolt plans it then ("Bolt is
  planning it…").

### Proposals

Sieve may propose to **merge** a thing with another, **split** some of its
signals off, or **rename** it. A proposal shows on the opened thing with
**Yes** and **No**; nothing changes until the team says Yes
(`proposals.ts`, `POST /api/kobble/signals/group/proposal`). No removes the
proposal and changes nothing; the same proposal is not made again while the
page is as it was.

### Heard again

A thing the team dismissed before, when it is said again, comes back as a
row that says when it was dismissed and how many people said it since (each
interview, customer or persona counts once). Dismissed things are kept with
the day they were dismissed so Sieve can recognise them.

A thing done leaves, and **Done**, under the things, has a row for each
(the last first): its title and where it went (Card #N with its column
on the board now, Added to #N, Moved into #N for issues, Exploration X-n,
or Dismissed), with links; it keeps the last 30.
A signal handled elsewhere leaves its thing.

Signals that come in after that are the same stack above the things ("2 new
signals", **Go through them**). Sieve reads only those, given the things on
the page: it adds a signal to a thing there, which shows **+1 new** and marks
the quote new, or makes a new thing
in its place in the order. The things, what was moved and Done stay. A run that
fails keeps what there was and says why.

What Sieve made of them is kept on this computer beside the signals
(`signals/.sorting.json`); a file in an earlier shape reads as never gone
through. Sieve is shown at work only while it goes through them. It also
matches the feedback board's posts to personas.

## Issues from the Backlog

A signal from the board's Backlog is an issue
([decision 0078](../../decisions/0078-backlog-issues-are-signals.md)); a thing
with issues in it acts on the issues themselves: see
[Sieve and the Backlog](sieve-backlog.md).

## Where it lives

`packages/server/src/extensions/signals/`: `sort.ts` and `sorter.ts` (going
through them, the things and what is done with them), `issue-acts.ts` (the
buttons on issues), `backlog.ts` (the Backlog read in), `proposals.ts` (Yes
and No); the page `packages/dashboard/src/extensions/signals/` (`sieve-*.tsx`,
`new-stack.tsx` (the stack), `thing-group.tsx` (a folding group), `thing-groups.ts`
(what the groups and cards are made of), `thing-row.tsx`, `thing-open.tsx`,
`thing-about.tsx` (the plan lines, who said it); the card's quick actions:
[the card](sieve-rows.md));
the guides
`packages/skills/guides/sorter.md` and `read-interview.md`.

## Checked and not checked

Checked by tests: the two groups, who said a thing and a card's second line (`thing-groups.test.ts` in the dashboard); Sieve going through them, Bolt's plans, the menu and a
thing's buttons (`sort.test.ts`), proposals changing nothing until Yes
(`sort-proposals.test.ts`), and the buttons on issues
(`backlog-buttons.test.ts`). Not checked: how well Sieve groups and judges
real signals; that rests on its guide.
