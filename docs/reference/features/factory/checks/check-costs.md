# What a check costs the computer

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [The Factory](../factory.md)

**Type:** Reference · Answers: how does the factory notice a check that takes too much memory or processor time, and who repairs it?

The factory measures every check it runs. Bolt is told the numbers and repairs
a check that got heavy, without anyone asking. No card waits for this, and no
card stops because of it.

## What is measured

For each check, with everything it starts:

- the most memory it held at once, and the programs that held it;
- the processor time, of all cores together;
- how long it took.

It works for every product, with nothing to set up. A check that ends within
two seconds is not measured. Nothing is measured on Windows.

## What Bolt knows

Each build starts with what the checks usually cost on this computer.

## When a card makes a check heavier

All tests are green, and a check took clearly more than on the other cards:

- half as much memory again, and at least 1 GB more; or
- twice the processor time, and at least two minutes more.

Bolt gets it back before the push, with the numbers and the largest programs.
What Bolt changes is checked again, then the card goes on, also when the check
is still heavy. A card is asked once. It uses none of the three rounds of
fixing. The usual cost is known after three runs of other cards.

## When a check is heavy without the card

The card goes on, and the factory puts a card "Heavy check: …" in **To do**, so
Bolt repairs it next. This happens when:

- another card's last run was as heavy, so the cause is on main; or
- the check holds more than half the computer's memory: two such checks side
  by side fill it.

While that card is open, no second one is filed. After it, one is filed again
only when the check became lighter and heavy again, or heavier still.

## For agents

| What                      | Where                                                           |
| ------------------------- | --------------------------------------------------------------- |
| The measuring             | `packages/server/src/program-costs.ts`                          |
| The runs and the judging  | `packages/server/src/extensions/factory/builder/check-costs.ts` |
| What Bolt is told, a card | `builder/heavy-check.ts`                                        |
| Where it is asked         | `ChecksStep` in `builder/checks-step.ts`                        |

- The last 20 runs of each check are in `check-costs.json`, beside the
  builder's working copies. A check not run for 30 days is forgotten.
- A `recheck` run, a red run and the merge queue's own runs do not count.
- Of a program's arguments only the file it was started with is kept: the
  others may hold a key.
- Tests: `packages/server/test/check-costs.test.ts`, `program-costs.test.ts`.

The checks it is part of: [All tests](factory-checks.md).
