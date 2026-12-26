---
status: accepted
date: 2026-12-25
decision-makers: danielplan
---

# Try it's word decides whether a card merges

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

[Decision 0990](0990-the-factory-guides-and-stuck-only-when-needed.md) merged a
card by itself only when Try it said `works` and every line on its page was
ticked. Try it rightly leaves a line open for what it couldn't see, so nearly
every card waited for a person. Of the last ten cards that reached Review, nine
had something open, 21 points in all. Only one was a decision. Nine needed
something the tester didn't have, six only show in real use, and five it could
have tried itself. When does a card need a person?

## Considered Options

- Keep "every line is ticked", and give the tester more to try with.
- Let Try it's word decide, keep open lines visible, and give the tester more
  to try with as well.

## Decision Outcome

Chosen: the second. A tester can't try everything, so a count of ticks keeps
asking a person to look at things nobody has to look at.

- `works`: the card merges, also with lines still open. They stay on the
  merged card.
- `broken`: it goes back to Build.
- `needs you`: it waits in Review with one sentence saying what the person
  should decide or look at. For three cases: a mistake would do real harm
  (money, people's data, something that can't be undone), the main thing
  couldn't be tried at all, or there is a choice nobody has made yet.
- A missing page, or one with nothing ticked, waits in Review whatever the
  word.
- All tests still pass before a merge, Auto-merge can still be switched off,
  and a person can always merge or send a card back. Merge asks first only for
  `needs you` and `broken`.

This replaces the part of decision 0990 about merging only when every line is
ticked. The rest of it stays.

### Consequences

- Good: a person is asked when there is something for a person to do.
- Bad: something nobody saw can reach main. The open lines say what.
- A card Try it says is broken can now be merged by a person who is asked
  first and says yes.

### Confirmation

`packages/server/test/merge-word.test.ts` and `merge-button.test.ts`; the
agent evals' three `word-` cases.
