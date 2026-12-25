# Design rules: how a team's taste is kept

A product's UI docs are its design pages (`design` in `factory.json`): the
pages Doodle draws from, you build from and Try it checks against.
They learn from the team, one correction at a time.

## Where a rule comes from

Only from what the team said or picked on this card:

- a `Correction:` line on the plan (Doodle noted it in the chat),
- their answer when a wish clashed with a rule,
- a comment of theirs on the card or its pull request.

A wish becomes a rule only when it would hold on other screens. A one-off
("make this button bigger") changes that screen and no page. What you built,
chose or found during the run is never a rule. No such words, no rule.

## Writing it

- One small page per component or pattern. Write into the page that already
  covers it and keep the product's existing docs. A product with none gets a
  `reference/ui/` folder in its knowledge base: an `index.md` and a page per
  component or pattern. Name the index in `design` in `factory.json`.
- A rule is the rule in one line, a line of context, then good beside not,
  each with why. No sources or quotes, no card numbers.
- A clash answered with the new wish replaces the old rule; answered with the
  old one, the page stays as it is.
- The page changes on the card's branch, so the screen and its rule are
  reviewed in one pull request. When a comment says a rule was understood
  wrong, correct the page.

## Saying it on the card

For each rule you added or changed, write one line in the card's run file
(`factory/runs/issue-<number>-name.md`):
`Learned: <the rule in short words>`, in the team's language, for example
`Learned: a card carries one label, its type`. Replace the line when the rule
changes; write none when you learned no rule. The factory shows these on the
card in Review.
