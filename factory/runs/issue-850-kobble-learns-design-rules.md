# #850 How Kobble learns your design rules

Card: https://github.com/danielplan/software-factory-core/issues/850

## The agreed plan

The card's text is the plan. In short:

- Doodle notes a team correction that would hold on other screens on the plan (`Correction: …`); a one-off changes that screen only. Nothing is asked, except on a clash with a rule, asked in the chat with what each answer does.
- The builder writes the rule in the product's UI docs at Record learnings, only from the team's words and picks on the card, never from what the run added.
- A rule: one line, a line of context, good beside not with why. No sources or quotes; existing docs are kept.
- The Factory card in Review says "Learned: <rule>"; no line when none.
- Doodle, the builder and the feature check read the same pages.

## Plan and checks

- The rules a run learned are `Learned: <rule>` lines in the card's run file; the factory puts them on the review-ready note as a hidden mark, and the card shows them (unit tests).
- Guides and skills say the rules above (tests on their words).
- By eye: the demo board's review cards with a learned rule, computer and phone width.

The exploration X-44 the card names is not in this copy; the card's text and drawing labels were used.

## Built

All of the plan. Checked: the tests near the change, the type check, lint, and the board in a browser with made-up rules on the demo board.

![A card in Review saying what it learned](issue-850-learned.png)

![The same at phone width](issue-850-learned-phone.png)

A copy's demo project made before this change needs `scripts/kobble-demo-board.ts` run on it again to show the made-up rules.

## Refactor

Reviewed the whole change against its callers: the note's marks, the board's read with the builder on and off, the guides and skills. No structural change needed. Fixed: the demo board script's type lacked `learned`, a comment line ran long, and the card feature page did not say the new line. Type check, docs check and the tests near it pass.

## Reach

- Review-ready note: hand-over, the card panel's history (the note's words), the board card.
- Skills `record-learnings` and `check-feature`, the builder's `building-screens` guide, Doodle's guides.
- Demo board script (made-up review cards). The Board gallery is the exploration board's, not the Factory's cards, so it is not changed.
