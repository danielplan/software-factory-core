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

## Later

Nothing.
