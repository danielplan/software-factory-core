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

## Result

Kobble now learns a team's design rules from their corrections. Doodle notes a
correction on the plan and asks only when a wish goes against a rule, the
builder writes the rule into the product's UI docs, and the card in Review says
"Learned: …".

How to try it: in an exploration, ask for something a design page forbids, pick
an answer, hand it off, and read the card in Review.

Checked with the real AI in this copy's demo project. Made there: a one-rule
`docs/reference/ui/` page for the first Doodle tries (removed again),
explorations X-7, X-8 and X-9, and cards #908 (merged in the demo) and #909
(sent back once). The paused and made-up cards were left alone.

### Proof

It works as intended: all 9 promises proven.

1. **Promise:** Each product keeps its own UI docs, one small page per component or pattern, and existing docs are kept.
   - **Did:** Built demo card #908, whose plan had a `Correction:` line, on a product with no UI docs.
   - **Saw:** The builder made `docs/reference/ui/index.md` and `cards.md`, listed the index in `design` in `factory.json` beside the theme file already there, and left the other docs as they were.
   - **Verdict:** Proven: the pages are on #908's branch and, after Merge, on the demo's main.
2. **Promise:** A rule reads as one line, a line of context, then good beside not with why, with no sources or quotes.
   - **Did:** Read the page #908 wrote.
   - **Saw:** "**The name on a card is always bold.** It is what people read first." Then Good "The name in bold, the rest in regular weight: it leads." beside Not "The name as light as the text around it: nothing says where to start." No card number or quote.
   - **Verdict:** Proven: the page has that shape.
3. **Promise:** Doodle notes a correction on the plan without asking to confirm; a one-off changes only that screen; only the builder writes rules.
   - **Did:** In X-7 wrote "make the middle card a little wider" for this sketch only, then "a price should always be bold, you read it first". In #908 the plan also had a one-off wider gap.
   - **Saw:** The plan got "Correction: a price should always be bold, you read it first." and no line for the wider card. No confirm question. The design pages were unchanged after Doodle. #908 learned the bold name only, nothing for the gap.
     ![Correction noted](factory/runs/issue-850-correction-noted.png)
   - **Verdict:** Proven: one line for the correction, none for the one-off. Doodle once offered to keep a rule without a hand-off; fixed below.
4. **Promise:** On a clash Doodle asks in the chat at once, naming the wish and the rule, with two answers that say what they do, and own words.
   - **Did:** Asked for a supplier on each card (X-7), a stock count (X-8) and light names (X-9).
   - **Saw:** "You asked for the supplier, but your rule says a card carries one label: its type. Which holds from now on?" with "Show the supplier too: Replaces the rule: cards carry type and supplier", "Keep only the type: Rule stays; supplier shows when a card is opened" and "Own words…". X-9 asked the same way against the rule the builder had written.
     ![The clash question](factory/runs/issue-850-clash-question.png)
     ![A clash with the builder's own page](factory/runs/issue-850-rule-round-trip.png)
   - **Verdict:** Proven: three different wishes, asked right then, matching the drawing. The chat otherwise looked as before.
5. **Promise:** The clash answer goes on the plan, saying whether the rule stays or is replaced.
   - **Did:** Picked "Keep only the type" in X-7 and "Show stock too" in X-8.
   - **Saw:** "Correction: Keep only the type (the Cards rule stays; this card shows no supplier)." and "Correction: Show stock too. The Cards rule is replaced: cards carry type and stock left."
   - **Verdict:** Proven: both answers landed on the plan. A replaced rule being rewritten by the builder was seen through promise 7.
6. **Promise:** The build writes the rule from the team's words only, in the same pull request as the screen, before the pull request opens; it records none of its own.
   - **Did:** Watched #908 and #909 through the builder's steps in the demo.
   - **Saw:** #908's pull request held the bold names and the new page together. #909, whose plan had no correction, made choices of its own (wrapping long words) and added no design rule and no "Learned" line.
   - **Verdict:** Proven: rules appeared only where the team had said something.
7. **Promise:** A misunderstood rule is corrected by commenting on the pull request before it is merged.
   - **Did:** On #909 in Review, wrote that the name is bold only in a list of cards, and sent it back.
   - **Saw:** The builder rewrote `cards.md` ("**The name is bold only in a list of cards.**", with good beside not) on #909's branch, and the card came back to Review saying "Learned: a card's name is bold only in a list of cards".
     ![Corrected rule](factory/runs/issue-850-corrected-by-comment.png)
   - **Verdict:** Proven: the old rule was replaced from one comment.
8. **Promise:** Doodle, the builder and the feature check work from the same pages.
   - **Did:** Merged #908, built #909, and asked Doodle for light names with #908's pages in place.
   - **Saw:** Doodle quoted the rule. #909's feature check wrote "Names stay bold (`docs/reference/ui/cards.md`)". No screen broke a rule in these runs, so a check catching one was not provoked.
   - **Verdict:** Proven: all three used the page the first build wrote.
9. **Promise:** The Factory card in Review says each learned rule in short words, and no line when there is none, in every language.
   - **Did:** Opened the board in English, Italian and German, on a computer and a phone width.
   - **Saw:** #908 showed "Learned: the name on a card is always bold". Cards with no rule showed no line. "Imparato: …" and "Gelernt: …" wrap inside the card, two rules and a long one included.
     ![After the real build](factory/runs/issue-850-real-run-learned.png)
     ![Italian](factory/runs/issue-850-learned-it.png)
     ![German on a phone](factory/runs/issue-850-learned-de-phone.png)
   - **Verdict:** Proven: seen on real and made-up cards.

### Fixed while checking

- Doodle offered "Kept as a rule for when product cards exist", though nothing
  is kept without a hand-off. Its guide now says never to say or offer that; the
  next clash (X-8) did not.
- The new "Learned" word was indented differently in the three language files.

### Journeys

1. **A person asks Doodle for something a rule forbids.** Explorations, new
   exploration, one message, pick an answer. The question, the plan line and the
   sketch followed. No console errors.
2. **A handed-off correction is built.** Card with a `Correction:` line, To do,
   builder on: Review with "Learned", Merge, then #909 on the new main. No
   console errors.
3. **The owner corrects a rule.** #909, Activity, Send it back: page and line
   updated.

### Later

- With merging by itself switched on, a card that learned a rule goes to Done
  without waiting and without the "Learned" line, so there is no chance to
  comment first.

### Next step

- **Answer:** Ready to merge
- **Say:** Doodle asked about clashing rules, the builder wrote and corrected rules, and the card said what was learned, all with the real AI in the demo project.

## Kept in the knowledge base

Decision 0109 (where design rules come from) and three lessons: the demo project of a step, a guide saying what never to offer, and the scripts the type check leaves out. No design rule: the team corrected nothing about how a screen looks on this card.
