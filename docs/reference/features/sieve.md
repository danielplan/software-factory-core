# Sieve

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does Sieve go through the new signals, and what does the team do with each thing it makes of them?

## What it does

Sieve is the kobold that sorts the new [signals](signals.md) when the team
asks, and the page it makes of them: signals in topics, each to hand off (a
bug) or explore first, with Done under them. It also reads [interviews](interviews.md).

**Sieve**, the sorter, goes through them when the team asks
([decisions 0051](../../decisions/0051-sieve-suggests-how-to-sort-the-signals.md)
and [0052](../../decisions/0052-sieve-goes-through-them-when-asked.md);
`packages/server/src/extensions/signals/sort.ts` and `sorter.ts`, guide
`packages/skills/guides/sorter.md`). It never goes through them on its own,
except that an interview just read is gone through at once. A new bug it
sorts is [tried out](sieve-try-out.md) in a copy.

## The page

Signals is one page ([decision 0086](../../decisions/0086-one-page-per-stage.md)),
calm: no counts above the filters, no pulsing dots. At the right end of the
title line is **Add interviews or notes**, the page's one blue button, with a
grey **Hand off N bugs** left of it when there are two or more bugs. Under
the title are a chip for each kind of source (tapping one shows only the
signals from it). The new signals are **one stack**, never a list: a card
with two more peeking out behind it, and in it Sieve's face, "7 new signals"
(the real count), the sources as small round icons and a blue **Go through
them**. While Sieve reads, the pile shuffles, a soft light sweeps over the
front card and the count gives way to "Sieve is reading…" (see
[movement](../ui/foundations/movement.md)). Sieve's face is only in the stack. An
interview being brought in is a row at the top ("Being transcribed on this
computer…", "Sieve is reading it…", or why it failed).

Sieve reads all the new signals, with where a test found each, the **open
cards** on the board (as the builder last read them), the open
explorations, the signals handled before and the things the team dismissed
before, read-only. It **files** them: each quote goes into a signal already
there or opens a new one (what one change answers together; the same cause,
screen or flow), and a new signal into a **topic** already there or a new one.
A topic is only a name, a folding group; every source feeds the same topics. Then, one Claude
call for each signal the round touched (a new one, or one that got quotes),
Sieve writes its **title, short description, longer description (free text, no
template) and type** from all its quotes (`describe.ts`, guide
`describe-signal.md`); an untouched signal is not written again, and a failed call keeps the words. The quotes stay as they came, word for
word, and are the truth: the words are written again from them.

The **type** (bug, wish or feedback) decides the way on: only a **bug** is
handed off (Bolt makes its quick plan, three at a time, kept with it); a wish or feedback is explored
first. There is no Later: what cannot be decided now is a question to explore,
and what is not wanted is dismissed.

Each signal is a small card of its own, in a folding group for its topic;
signals from before topics are in **Not sorted yet**, last
([the card](sieve-rows.md)). A card shows the round icon of its type, its
title and short description. Opened, it shows the longer description, then
**What we heard**: each quote with the icon of its source, whose words it is
(User words, Team note, Test finding, App event), where and when. Then Sieve's
proposals. The buttons are on the card:

- **Hand off** (bugs only) makes the card in To do with Bolt's plan as its
  agreed plan, at once, with every quote's mark. **Add to #N** (the open card
  it is the same as) adds the quotes and their marks to that card as a
  comment instead. A card made of an interview's signals carries only Sieve's
  one-line summary, never the person's words, name or the interview's title.
- **Explore** (on every signal) puts them all into one exploration (the open
  one Sieve named, else a new one named after the signal) and opens it, so
  Doodle starts from the signals.
- **Dismiss**, a small X.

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

A signal done (handed off, explored or dismissed) leaves, and **Done**, under the topics, has a row for each
(the last first): its title and where it went (Card #N with its column
on the board now, Added to #N, Moved into #N for issues, Exploration X-n,
or Dismissed), with links; it keeps the last 30.
A signal handled elsewhere leaves its thing.

Signals that come in after that are the same stack above the things ("2 new
signals", **Go through them**). Sieve reads only those, given the things on
the page: it adds a quote to a signal there, which shows **+1 new** and marks
the quote new, or makes a new signal in its place in the order. New evidence
about something already done is a new signal; the done one stays in Done. The things, what was moved and Done stay. A run that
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

`packages/server/src/extensions/signals/`: `sort.ts` and `sorter.ts` (filing,
the signals and what is done with them), `describe.ts` (their words),
`issue-acts.ts`, `backlog.ts`, `proposals.ts` (Yes and No); the page
`packages/dashboard/src/extensions/signals/` (`sieve-*.tsx`, `new-stack.tsx`,
`thing-group.tsx` (a folding group), `thing-groups.ts` (topics, voices),
`thing-row.tsx`, `thing-open.tsx`, `hand-off-all.tsx`); the guides
`packages/skills/guides/sorter.md`, `describe-signal.md` and
`read-interview.md`.

## Checked and not checked

Checked by tests: topics, voices, places and the source filter
(`thing-groups.test.ts` in the dashboard); Sieve filing, describing only the
touched signals, Bolt's plans and the buttons (`sort.test.ts`), a file from
before topics reading as Not sorted yet (`sort-topics.test.ts`), proposals
(`sort-proposals.test.ts`) and the buttons on issues
(`backlog-buttons.test.ts`). Looked at in the browser, with a real run on the demo's signals (a backlog
idea and a usage event joined in one signal), and the page's states. Not checked: how well Sieve files and
judges real signals; that rests on its guides.
