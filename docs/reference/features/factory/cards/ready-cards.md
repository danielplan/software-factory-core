# Ready cards

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [The Factory](../factory.md)

**Type:** Reference · Answers: when does a card go to Ready, and what happens to a plan that still leaves a decision to the owner?

A card goes to **To do** (the command line calls it ready) only when its plan
leaves no decision to the owner. With one left, the card waits in Backlog,
stuck, with the question on it.

```mermaid
flowchart TD
  A[Plan agreed] --> B{Decision left to the owner?}
  B -->|No| C[To do]
  B -->|Yes| D[Backlog, stuck, with the question]
  D -->|You answer| C
```

## When the plan is checked

The check runs once for each card, where a plan is agreed:

- **`software-factory card agree`**, in a terminal.
- **Sending an exploration to be built**, with its button or by Doodle, for the
  card or for each part of a split.

It looks for what is still yours to decide: a step where the owner chooses, an
open point that blocks the build, a question to you, a choice the plan leaves
open. A detail Bolt can decide and cheaply change later is not one, nor is a
choice the plan already made.

A plan that says which of the Expert's points are left to Bolt (you pressed
**Let Bolt decide**, or sent it with a point open) is not checked.

## When a decision is left

- The plan is written into the card as usual.
- The question goes on the card, and it shows in the **Stuck** bar as
  **Your decision** ([stuck cards](stuck-cards.md)).
- Sending an answer there moves the card to To do. So does moving it there
  yourself. The plan is not checked again.

`card agree` says so in its answer. Doodle says which card waits and why; the
other parts of a split go to To do as usual, each waiting for the one before.

## When the check cannot answer

The card goes to To do: planning never stops because of the check. This happens
without Claude Code, when the run fails, or when the answer is unclear. Bolt is
then the second guard and asks when only you can decide.

## For agents

| What                  | Where                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------ |
| The check and holding | `packages/server/src/cards/readiness.ts` (`ownerCheck`, `holdForOwner`)                                            |
| `card agree`          | `packages/server/src/cards/verbs.ts`; Claude Code is passed in by `packages/server/bin/command.ts`                 |
| The hand-off          | `extensions/explorations/hand-off-cards.ts` (`finishedCards`), `split.ts`, `hand-off-result.ts` (what Doodle says) |
| Let Bolt decide       | `extensions/explorations/expert-state.ts` writes the words (`LEFT_TO_BOLT`) that skip the check                    |

- The check is Claude Code with no tools. It reads meaning, not words, and only
  its last line counts: `READY` or `OWNER: <question>`.
- The hand-off leaves a card Bolt already took where it is.
- The question is a factory note of kind `question` with the hidden ask block,
  and the card gets the `factory: stuck` label.
- Bolt's own stop is words in its guide (the `build` page), not code.
- **Tested** (`readiness.test.ts`): `card agree` with and without a decision,
  an unreadable answer, the last line only, a hand-off, a card already taken.
- **Not tested:** the real Claude Code's judgement of real plans.

**Why:** [the lesson on the check](../../../lessons/factory/ready-cards.md)
