# Ready cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: when does a card go to Ready, and what happens to a plan that still leaves a decision to the owner?

A card is Ready only when no owner decision is left. Builder time is not spent
on a card that cannot be finished: a card whose first step was the owner's call
used to be taken, built for a while, and stopped.

## The readiness check

When a plan is agreed, a small judgement reads it before the card moves to
Ready (`packages/server/src/cards/readiness.ts`, `ownerCheck`). It looks for
what is still the owner's to decide: a step that says the owner decides, open
points that block the build, a question put to the owner, a choice the plan
leaves between options. It reads what the plan means, never words, and ends
its answer with `READY` or `OWNER: <question>`; only that last line counts.
It runs in Claude Code with no tools, once per plan.

It runs where a plan is agreed:

- **`software-factory card agree`**, in a terminal, with the computer's
  Claude Code.
- **The hand-off** of an exploration (the Hand off button and Doodle's
  hand-off), for the one card or for each part of a split.

A detail the builder can decide itself and change cheaply later is not an
owner decision, and a choice the plan already made is not one either.

## A plan with an owner decision

The card does not go to Ready. The plan is written into it as usual, the
question goes on it as a factory note of the kind `question` (with the hidden
ask block, so the Factory page shows it like any other question), the card
gets the `factory: stuck` label and waits in Backlog. The Factory page shows
it under **Stuck** with "Waiting for your answer" and the question. Sending
an answer there posts it and moves the card to To do, where the builder takes
it; moving the card to To do after a comment on GitHub does the same. The
check does not run again on the answer.

`card agree` says so in its answer; Doodle tells the team the card waits in
the backlog with the question, and which one (a split's other parts go to To
do as usual, each waiting for the one before).

## When the check cannot answer

A check that cannot answer (no Claude Code, a failed run, a last line that is
neither `READY` nor `OWNER:`) lets the card through: planning never stops
because of it. The builder is the second guard: before `implement` it reads
the plan's steps for an owner decision, and when it meets one it stops at the
start, asks on the card and ends with `STATUS: blocked`, with no code and no
work around it (`packages/skills/skills/factory/first-look.md`, linked from the guide's "Building"). The
card goes back to Backlog, stuck.

## Where it lives and what was checked

| Part                      | Where                                                                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| The check and the holding | `packages/server/src/cards/readiness.ts`                                                                                            |
| `card agree`              | `packages/server/src/cards/verbs.ts`; the Claude Code is given in `packages/server/bin/command.ts`                                  |
| The hand-off              | `extensions/explorations/hand-off-cards.ts` (`finishedCards`, `handedOffCard`), `split.ts`, `hand-off-result.ts` (what Doodle says) |
| Checked                   | `readiness.test.ts`: agree with and without an owner decision, an unreadable answer, the last line only, a hand-off of one card     |

Not checked: the real Claude Code's judgement of real plans (the tests use a
pretend one), and the builder's own stop at the start, which is the guide's
words to the agent.
