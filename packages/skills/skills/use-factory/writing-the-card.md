# Writing the card, and what comes between cards

Read this before `card new` and `card agree`, and when the owner wants to add to a card. [Back to the skill](SKILL.md).

## Writing the card

- **The plan is all the builder sees.** It works in the project's repository and cannot read the chat or files elsewhere. Put the full text in the plan (lists, drafts, wording), never a pointer to it.
- **Keep the person's own words.** For feedback from someone who used the product, quote them next to the problem and keep their goal as the card's goal. Do not swap in a feature near it or add steps they never asked for.
- **Say why earlier tries missed** when the same thing was built before.
- **The check is the case that failed**, done again, with pictures when it can be seen.
- **One card**, unless the owner asks for a split, also when it is big.
- The plan stays short: what to build, what not, the checks, the decisions with why.

## Order between cards

- Set `card depends <n> --on <m>` **before** `card agree`: the builder may start within seconds.
- Look for a card that is being built on the same part (`card list`), and wait for it the same way.

## Adding to a card

- Still in To do: a comment and a new `card agree` with the full plan.
- Already being built: do not count on a comment being read. Make the addition a card of its own that depends on it.
  When the running card would build the wrong thing, pause it and send it back to To do from the page, after looking whether it has work that would be lost.
