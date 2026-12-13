# No prototype needed for small screens (card #460)

## Request

[Card #460](https://github.com/danielplan/software-factory-core/issues/460):
a prototype is never a condition for hand-off. Small screens made of the
product's pieces go from the plan and the sketch; a prototype is offered once,
only for a new screen whose look is really open; with several unchosen,
Doodle asks once which one (or none), then hands off.

## What the code had (first look)

The card's Tech lines name a `show_result` refusal for screens without a
prototype and wording ("only after they tried its prototype", "offer the
prototype instead") in the show-what-you-get guide. This core has neither:
`resultOf` (`asks.ts`) refuses only when no line shapes the outcome or the
lines are too few or long, and the guide says nothing about prototypes. So
there was nothing to remove; the test "a screen sketch alone is accepted" is
added as a guard. What did push Doodle towards a prototype is the coach guide
(`exploration-coach.md`): "Never offer to hand off while several prototypes
are on the board and none is agreed", no small-screen rule, and the
hand-off refusal telling the team to "tell Doodle which one".

## Plan and checks

- Coach guide: the "real app" rule says never a step, offered once for a new
  screen whose look is open, none for a small screen of existing pieces; the
  hand-off rule says a prototype is never a condition, and asks once (`ask`,
  one tap, prototypes and "None, from the plan") when several are unchosen.
  Word count did not grow (the guide is past its limit).
- `show-what-you-get.md`: one line, the result never waits for a prototype.
- `agreeFirst` (`actions.ts`): the refusal says the team says once which to
  build, or none (from the plan), then Doodle agrees it or takes them all off.
- Tests: `outcome-shaping.test.ts` (small screen: result shown, hand-off goes
  on), `exploration-guide.test.ts` (wording present, old wording absent),
  `explorations.test.ts` and `explorations-handoff.test.ts` (refusal text),
  `explorations-drawings.test.ts` (heading).
- Docs: `explorations.md` and `prototypes.md` rules, no growth in words.

## Refactor review

Reviewed the diff against its callers. One gap: the coach guide tells Doodle to
put the "which prototype" question through `ask`, but the tool's description
allowed only two uses and said never to ask what the plan decides. Its
description (`ask-tool.ts`) now names this third use, written as joined
sentences (the old line was 1,449 characters, past the limit). No behaviour
change. Not changed: the `ask` tool takes 2 to 4 answers, so a board with four
prototypes plus "None" would not fit in one question (boards keep four at most,
so it fits unless variants are listed too).

## What a company has to do

Nothing: guides and server come in one release. No migration.

## Later

- The `hand_off` tool description (`hand-off-tool.ts`) still says only "with a
  prototype on the board it must be agreed first"; its line is already past
  the line limit, so it was left alone.
