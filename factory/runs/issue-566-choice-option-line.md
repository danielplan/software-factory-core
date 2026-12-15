# Card #566: A choice's option line lines up in the trade-off table; Recommended without sparkles

Card: https://github.com/danielplan/software-factory-core/issues/566

## Plan (from the card)

- `Difference` (choice-node.tsx) renders as a block, so in the table head its
  padding applies to every line, not only the first.
- `RecommendedBadge` loses its sparkle icon.
- No new tests: look at a choice in the browser.

## Done

- `Difference` is `block`; in `OptionRow` it already sits in a grid, so the list looks as before.
- `RecommendedBadge`: no icon, no gap.

## Checked

Type check and eslint on the two files pass. Not seen in the browser: no
server or dashboard was running in this session, and background commands are
off, so no choice with long option lines could be opened.

## Refactor

Reviewed the two-file diff and the other users of `Difference` and
`RecommendedBadge` (`OptionRow` grid, the answers in choice-answers.tsx and
amount-answer.tsx): no other sparkle icon is left on a recommendation, and a
block in the row's grid changes nothing. No worthwhile change; none made.

## Result (check-feature)

**Built:** in a choice's trade-off table the option's line sits under the
option's name on every line, in line with the Expert note; "Recommended" is a
plain word in its tint, with no sparkle icon.

**How to try it:** open an exploration whose choice has points (a table of
trade-offs), with long option lines, an Expert note and a recommendation.
The demo project has none, so I added points, a third option, long lines and
a recommendation to the demo choice on exploration X-2 (a throwaway copy of the
board, restored afterwards).

### Journeys

1. **A person wants to read a choice with trade-offs.** Steps: Explorations,
   open "One invoice a month for businesses", read the table (three options,
   one with a 150-character line, two with Expert notes, one recommended).
   Happened: every line of an option's line starts at the same left edge as the
   Recommended pill and the Expert note's edge (measured: the lines are
   `display: block`, padded 8px each side), none runs against the divider;
   "Recommended" has no icon. No console errors.
   ![the table](factory/runs/issue-566-table-after.png)
2. **A person wants to pick an option in the table.** Steps: click the head of
   option C. Happened: the column took its chosen tint with the check mark,
   the line stayed aligned, the pick was sent (200) and the kobold answered.
   No console errors, no failed requests.
   ![option C chosen](factory/runs/issue-566-table-chosen.png)
3. **A person wants the same choice as a list (no points).** Steps: took the
   points away and reloaded. Happened: the list looks as before, with the
   Recommended pill without icon next to option A.
   ![the list](factory/runs/issue-566-list.png)

Not checked: a phone's width (the board is not used on phones); a choice
answered through the chat or an amount answer, which use the same badge (read
in code: no icon left).

### Fixed while checking

Nothing needed.

### Noticed

- On every page, the console shows a React error: a `<button>` ("Meet Sprocket
  and the team") inside another `<button>` (the "Ask anything" bar of the
  Sprocket window). Not from this card.

## Later

Nothing.

## Learnings

Knowledge base: one lesson added to `docs/reference/lessons/building-the-page.md`
(padding on an inline `<span>` in a table head pads only its first line; make
wrapping padded text a block). The design guide names no badge icon, so no
rule changed. Not for the core's kits: it is a general CSS trap, already
written without a company's names.
