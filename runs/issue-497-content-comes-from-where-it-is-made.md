# Content a product makes comes from where it makes it (card #497)

## Request

[Card #497](https://github.com/danielplan/software-factory-core/issues/497).
When a prototype shows content the product would make itself (suggested
questions, defaults, examples, lists), Doodle builds it from where the
product would really make it and settles that logic with the team instead of
typing in fixed text; the Expert asks where such content comes from and
whether it fits every business.

## What was built

- **Doodle's guide** (`packages/skills/guides/exploration-prototype.md`, the
  "As minimal as possible" bullet): the team's words go straight into the
  screen; content the product would make itself comes from the made-up
  world's data, the business's setup or its AI, never fixed text; undecided
  logic is settled on the board first (a sketch beside the screen: source,
  rule, what shows when it doesn't fit; the rule on the plan; a team
  question only if it changes what they get). The guide went from 480 (main) to 479
  words by tightening other bullets without dropping a rule (the test keeps
  it at 480 or fewer).
- **The Expert's guide** (`packages/skills/guides/expert.md`, Product step 1):
  say back where each piece's content comes from, and ask whether it fits
  every business the product is for (one without sales, a new one with no
  data). 1,532 words, from 1,533.
- Tests in `packages/server/test/exploration-guide.test.ts`; docs line in
  `docs/reference/kobolds.md` (the page is near its size limit, so
  `features/prototypes.md`, over it, was not grown).
- The made-up world is unchanged; no migration (the guides are the core's and
  arrive with the upgrade).

## Checked

- The guide tests pass. Not checked here: the card's own check (a live
  exploration whose screen shows suggestions, with two situations).

## Result

Checked by a second conversation that did not build it.

**What was built:** two guide edits (Doodle's prototype guide, the Expert's
Product step 1), a test for each, and a line in `docs/reference/kobolds.md`.
Both guides are one word shorter than on main (479 and 1,532), as the card asks.

**How to try it:** open an exploration whose screen shows suggestions or
examples (for instance a chat's empty state). Doodle's board should show a
small logic sketch beside the screen (source, rule, what shows when it
doesn't fit), the prototype should take the content from the made-up data or
setup (two `?state=` situations showing different suggestions), and the
Expert should ask "where does this come from" and whether it fits every
business if it finds fixed text.

**Journeys**

- Read the card, the run file and the diff against main: the two guide edits
  match the plan's steps 1 and 2; the made-up world's section is untouched.
- Guide tests (`exploration-guide.test.ts`) run: 9 of 9 pass; word counts
  479 and 1,532, both within the limits; Prettier and `check:docs` pass.
- Opened Kobble's page (Home and Explorations) in the running copy: they load
  and show their content, nothing around the change broke
  (`factory/runs/issue-497-home.png`, `factory/runs/issue-497-explorations.png`,
  and again on the second check `factory/runs/issue-497-check-home.png`).
- Read both guides whole, as Doodle and the Expert would: the new rules read
  clearly and match the plan; the made-up world's section is untouched.

**Not checked:** the card's own check, a live exploration where Doodle and
the Expert (AI) read the new text. Those need an AI service this copy does not
have and no stand-in exists; what a model does with the wording was not seen.
The builder trimmed some other sentences in both guides to stay within the
word counts (for example the Expert's "How clean the code is gets checked when
the feature is built" line, and Doodle's example line for a stuck message); the
trims keep each rule, but the owner may want to look at them in the pull request.

**Fixed while checking**

- `exploration-prototype.md`: two bullets the earlier trims left as ragged
  lines (one very long, one short) are wrapped evenly again, keeping the
  pinned phrase "never end with what you did not try" on its line; 479 words,
  guide tests 9 of 9.
- `docs/reference/kobolds.md`: the new sentence sat between Doodle's text and
  "It thinks first…", so "It" read as the content. Reworded it and moved the
  Expert's part into the Expert's bullet.

**Later**

- The console shows two errors on every page, "In HTML, <button> cannot be a
  descendant of <button>" (a hydration warning in the Home/page shell); not
  from this branch, which changes no dashboard code.

## Knowledge base

- Lesson added to `docs/reference/lessons/doodles-guide-and-tools.md`: fixed
  text for content the product makes, and the word counts that hold both
  guides.
- Suggestion for the factory core: none, the card is the core's own.

## Merge of main

Main's card #493 reworded the same bullets of the prototype guide. The merge keeps
its `basedOn` wording and this card's rule; the guide was trimmed again to main's
480 words (479 now), and the test's ceiling moved from 476 to 480 with it.

## Refactor

Reviewed the two guide edits, the two tests and the docs lines against the plan and
the callers (the guides are read by Doodle's and the Expert's turn prompts; the
tests pin their phrases and word counts). One fix: the lesson still named the
prototype guide's old count (476); it says 480, as the test holds. Nothing else
worth changing: no code, no new abstractions. Both guides stay at or under
main's word counts.
