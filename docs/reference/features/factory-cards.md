# The Factory's cards and their panel

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does a card on the Factory board show, where are the settings, and what is in a card's side panel?

## What it does

A board card is quiet: its number, the type as a small coloured icon (the
name is its tooltip) and its title. The column names the stage, so only a
special case shows a small chip top right: the step a building card is on,
**All tests 4 min** (the step in the chip's weight, the minutes of that step
lighter beside it, no dot between; **Building** only before the first step
begins), grey when another computer builds it; **Waiting**, **Hint
sent**, **Clash** (red border), or a pause or question from the status sign.
A started card says on which computer it is, and the one this computer is
building has a blue edge and Bolt at work ([where a card is
built](building-status.md#on-the-card)). In Review a card says how much was proven, the open lines by name and has a
small **Merge** ([a card's page](card-page.md#in-review)); its pull request is
linked on the opened card only. Elsewhere a pull request shows as a link,
**Merged** once merged. An answered card says "Your answer is with Bolt: …".
Where a card came from and the account that builds it are in its panel. Column
heads have an icon, a name and a count, all four the same height; **How it
builds** is at the head of Building and the **Auto-merge** switch at the head of
Review, on the same line as the name ([merging](merging.md);
`board-card.tsx`, `card-review.tsx`, `card-chip.ts`, `auto-merge.tsx`). Hover
and press, signs popping in and Bolt hammering show only with motion allowed.

## The panel

A card opens in a side panel: its head (number, the type chip that opens the
three types, the card's sign as on the board, a more menu with **Delete
card**, which takes two clicks, and close), the title, then three tabs
(`card-panel.tsx`). **Live** is there only while an agent works on the card
and is what the panel opens on: the stage line, Bolt over the builder's
step-by-step window, **Pause** and **See where it is on the line**. The
stage line draws the steps of the line the card runs on (the same line **See
where it is on the line** shows, a team's own line and steps left out
included) as small marks: done ones ticked, the one it is on lit up with its
name, the ones to come plain, their names on hover and for screen readers;
under it one sentence on what the step does ("Session 2 of 3" when it has
several). A card that asks, waits for a pause to end, is held or stuck shows
the same line on the **Card** tab, lit where its run stopped (from the run's
record) in the state's colour and icon, with what happens next in words; a
card built on another computer adds where and its last sign of life, which
a card built here never shows. A step the card went back to is the current
one again, the ones after it to come; while a fixer works (Resolve conflicts,
Fix the checks) the step it stands beside is lit under the fixer's name. The
core's steps are named in the language shown; a team's own step shows the
name the team gave it (`stage-line.ts`, `stage-row.tsx`, `step-names.ts`).
**Card** has one plain status line ("Building, session 2 of 3", "Waiting for your
answer"), **Pause** or **Resume** and **Back to To do** when no agent works,
**Needs you** (only while the builder asks something, with its suggested
answers, an own-answer box, Send and Talk it through), in Review the box
with Merge, Try it and Ask for a change, then the [card's page](card-page.md),
**What it asks for** (and the agreed plan, folded), the exploration it came
from, whose factory builds it and last the pull request. **Activity** is the history, a timeline by
day with one short line per builder note and a person's words as a bubble; in
Review with an open pull request, the ask-for-a-change box is fixed at its
foot. The status line and the note lines come from the factory's notes on the
card (`note` on each message of the card's read) and the board's column
(`card-view.ts`).

The panel has at most one small heading per part (an icon, then the words) and
few text styles: headings, steps, and small times and day lines. A builder step
in the timeline is a round icon and one line with no name; a person's words are
a soft bubble with only their name. The box that waits for the owner is framed
in amber and looks the same above the columns and in the panel
(`waiting-card.tsx`, `panel-card.tsx`).

## Where it lives

`packages/dashboard/src/extensions/factory/`: `board-card.tsx` and
`status-sign.tsx` (the card and its chip, worked out in `card-chip.ts`),
`stage-row.tsx` (the stage line, worked out in `stage-line.ts`, with the
words of the steps in `step-names.ts`),
`board-column.tsx` and `auto-merge.tsx` (the heads), `builder-pill.tsx`
with `held-switch.ts` (the builder), `card-panel.tsx`, `panel-tabs.tsx`,
`panel-live.tsx`, `panel-card.tsx` and `card-menu.tsx` (the panel).

## Checked and not checked

Checked by tests: the chip a card gets, its step and the minutes of a build
(`card-chip.test.ts`), the stage line for the first, a middle and the last
step, a step gone back to, steps left out, a team's own step, a fixer and a
card that stopped (`stage-line.test.ts`), the steps' words in every language
(`step-names.test.ts`), the switch's held position (`held-switch.test.ts`), the
panel's status and note lines (`card-view.test.ts`), the words in every
language (`i18n.test.ts`). Looked at by eye in a browser: the board with each
hard case (a very long title, no type, building with no steps yet, paused,
asking, stuck, a clashing pull request, the builder off), the panel's tabs and
a suggested answer sending once.
