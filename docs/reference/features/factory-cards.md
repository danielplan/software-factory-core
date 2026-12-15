# The Factory's cards and their panel

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does a card on the Factory board show, where are the settings, and what is in a card's side panel?

## What it does

A board card is quiet: its number, the type as a small coloured icon (the
name is its tooltip) and its title. The column names the stage, so only a
special case shows a small chip top right: **Building · N min** (with a thin
strip and one line, "Now: …", of what the builder does), **Waiting**, **Hint
sent**, **Clash** (red border), or a pause or question from the status sign.
A pull request shows as a link, **Merged** once merged. Where a card came from
and who builds it are in its panel. Column heads have an icon, a name and a
count; **How it builds** is at the head of Building and Auto-merge with Merge
all are in a small settings menu at the head of Review (`board-card.tsx`,
`card-chip.ts`, `review-settings.tsx`). Hover and press, signs popping in and
the hammer bobbing show only with motion allowed.

## The panel

A card opens in a side panel: its head (number, the type chip that opens the
three types, the card's sign as on the board, a more menu with **Delete
card**, which takes two clicks, and close), the title, then three tabs
(`card-panel.tsx`). **Live** is there only while an agent works on the card
and is what the panel opens on: the stage line, Bolt over the builder's
step-by-step window, **Pause** and **See where it is on the line**. **Card**
has one plain status line ("Building, session 2 of 3", "Waiting for your
answer"), **Pause** or **Resume** and **Back to To do** when no agent works,
**Needs you** (only while the builder asks something, with its suggested
answers, an own-answer box, Send and Talk it through), the pull request,
**What it asks for** (and the agreed plan, folded), the exploration it came
from and whose factory builds it. **Activity** is the history, a timeline by
day with one short line per builder note and a person's words as a bubble; in
Review with an open pull request, the ask-for-a-change box is fixed at its
foot. The status line and the note lines come from the factory's notes on the
card (`note` on each message of the card's read) and the board's column
(`card-view.ts`).

## Where it lives

`packages/dashboard/src/extensions/factory/`: `board-card.tsx` and
`status-sign.tsx` (the card and its chip, worked out in `card-chip.ts`),
`board-column.tsx` and `review-settings.tsx` (the heads), `builder-pill.tsx`
with `held-switch.ts` (the builder), `card-panel.tsx`, `panel-tabs.tsx`,
`panel-live.tsx`, `panel-card.tsx` and `card-menu.tsx` (the panel).

## Checked and not checked

Checked by tests: the chip a card gets and the minutes of a build
(`card-chip.test.ts`), the switch's held position (`held-switch.test.ts`), the
panel's status and note lines (`card-view.test.ts`), the words in every
language (`i18n.test.ts`). Looked at by eye in a browser: the board with each
hard case (a very long title, no type, building with no steps yet, paused,
asking, stuck, a clashing pull request, the builder off), the panel's tabs and
a suggested answer sending once.
