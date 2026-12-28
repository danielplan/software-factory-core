# Mimic tries it, the step

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [The Factory](../factory.md)

**Type:** Reference · Answers: who tries a built card, how does it end, what happens when it cannot look, and what does its copy have?

Mimic tries every built card after **All tests**: someone who did not build it
finds out whether it does what the card asks. It ends with one word, **Works**,
**Broken** or **Needs you**, and writes the [card's page](../cards/card-page.md).

```mermaid
flowchart TD
  A[All tests pass] --> B[Mimic tries it]
  B -->|broken| D[Back to Build]
  D --> A
  B -->|works or needs you| C["Pull request, then<br>merge or Review"]
```

## While Mimic tries a card

- The board card and the opened card show Mimic's face and "Mimic is trying it",
  also when another computer runs the step.
- The row of [kobolds](../../../kobolds.md) shows Mimic at work.
- How it builds draws Mimic on the step **Mimic tries it**.
- Once Mimic gave its word, the opened card heads the page "Mimic's page".

It is the third step of the [build line](../build-line.md). Mimic has a
conversation of its own: it knows the card, not Bolt's talk. Where there is
something to see it uses the running product like a person; otherwise it reads
the change and its tests. It may fix a small thing, but never builds. How deep
it goes is its own call.

Mimic's other job is [Testing](../../testing/testing.md), where nobody tells it
what to look for. **Try it** is something else: the button that opens a card's
version for you ([Try it](try-it.md)).

## How it ends

| Mimic's word  | What happens to the card                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Works**     | Pull request. Merged by itself when **Auto-merge** is on and at least one line of its page is ticked; else it waits in Review |
| **Broken**    | Back to Build with the page, twice at most; then a person is asked                                                            |
| **Needs you** | Pull request, then it waits in Review                                                                                         |

- Lines left open do not stop a card that works.
- A branch that changes nothing has nothing to try.
- When a card only goes back for the tests, Mimic tries it again only if the
  product was changed for it since
  ([the build line](../build-line.md#the-same-code-is-never-tested-twice)).

## What it has to look at

Mimic is told which products the card changes, and whether each runs or is
switched off. A product counts as changed when a changed file is in its folder
or in its `alsoChecks`. When Mimic ends without one of them having run, it is
not sent back: the card's page says **Changed, but not tried running** and
names it. Its word still decides what happens to the card.

## When it cannot look

Mimic cannot always see everything. That is mostly no reason to stop.

| What is missing                         | What happens                                                                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A product did not start                 | Mimic still runs, is told why, and leaves open what only a running app can show                                                                                    |
| A key, account or device the copy lacks | The line stays open, saying how a person can see it                                                                                                                |
| A browser, for a product with a screen  | The step is [tried again](../cards/stuck-and-paused-cards.md#something-went-wrong); the third time a person is asked ([Mimic's browser](feature-check-browser.md)) |

## Its copy

Before the step, the factory starts the copy's products with a screen on ports of
the copy's own, and stops them afterwards
([starting a copy's products](../copies/copy-start.md)). Mimic can
[have a switched-off one started, and restart one](step-products.md). What needs a key or an account is made up
or given only for trying:
[what the copy has instead of keys](feature-check-copy.md).

## For agents

| What                                | Where                                                        |
| ----------------------------------- | ------------------------------------------------------------ |
| The step: rounds, passing it by     | `packages/server/src/extensions/factory/builder/try-step.ts` |
| One turn, with the products running | `builder/try-turn.ts`, `builder/copy-servers.ts`             |
| What the word does to the card      | `builder/proven-step.ts`, `flow-steps.ts`                    |
| What Mimic is told                  | `packages/skills/skills/try-it/`                             |

- The step's id on the line is `check-feature` and its pages are in `try-it/`,
  so a project's own pages and flow keep working.
- The step runs on Bolt's model and works without Testing; Mimic's model setting
  is for Testing.
- A page Mimic did not write is asked for once. Without one, the card goes on
  with no ticks.
- In a job that only takes in main or hands the card over, nothing is built: a
  broken card then waits for you in Review.
- Pauses over 10 seconds are refused to every Claude Code agent of the
  factory ([what an agent may run](../agent-permissions.md)): slow work is
  waited for with `wait_for`, which can also pause for up to 30 seconds. What
  an app the factory started last wrote is read with `app_log`.
- The saved cases that test this step's agent are in
  [repeatable agent evals](agent-evals.md).

**Why:** [Build, All tests, try it, merge](../../../../decisions/0115-build-all-tests-try-it-merge.md),
[Mimic's word decides a merge](../../../../decisions/1041-try-its-word-decides-a-merge.md)
