# A card's steps, live

[Knowledge base](../../../index.md) · [Features](../../index.md) · [The Factory](../factory.md)

**Type:** Reference · Answers: how does a running card's line reach the page, and why does nothing else on the page draw again?

While an agent works on a card, its panel shows each step as it happens, on the
**Live** tab and under **See what it's doing**. Each new line is sent on its own,
so the rest of the page does not draw again.

```mermaid
flowchart TD
  A[Agent writes a line] --> E[Small event for that card]
  E --> P[The card's panel shows it]
```

## What you see

- A new step appears at the end of the list.
- The list holds the last 40 steps. Once full, the oldest fades out.
- When the card goes on to the next step of the line (taking it is the first),
  the board is read again. The card's column, sign and stage line then follow by
  themselves, without **Read it again**.

While a card's checks are held back by a [merge that goes
first](../checks/near-tests-and-cores.md#the-merge-run-goes-first), its line
says so instead of the latest step. The list below keeps every step.

## For agents

| What                        | Where                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| Sending a line or the state | `packages/server/src/app/activity.ts`; `ActivityView` in `packages/server/src/api-builder.ts` |
| The last 40 steps           | `packages/server/src/extensions/factory/builder/running.ts`                                   |
| Reading the board on a step | `packages/server/src/extensions/factory/builder/run-job.ts` (`onStep`)                        |
| The page's cache            | `packages/dashboard/src/api/activity.ts` (`useActivity`)                                      |
| The list                    | `packages/dashboard/src/components/agent-trace.tsx`, `src/lib/trace-rows.ts`                  |

- A line is an `activity` event on the page's stream (`/api/events`) with the
  card's number, latest step and last steps.
- The whole state is sent only when something other than a job's line changed.
  `/api/state` still carries the lines, so a fresh read or reconnect shows them.
- The page keeps each card's line under its own query, `["activity", number]`.
  Every state also sets the lines, so a line is never older than the state.
- The [app API](../../../built/app-api.md)'s stream does not carry lines.
- A board on this computer sends no events of its own, hence the read at each
  step.

Checked by tests:

- a build's lines are an activity of their card, not a change of the state
  (`builder-activity.test.ts`, `activity-stream.test.ts`);
- an activity event tells no reader of the state (`activity.test.ts`);
- rows keep their keys (`trace-rows.test.ts`);
- the board follows the steps (`builder-board-follows.test.ts`).

Not tested: how the page draws (no test renders components). The fade and the
rise are checked by eye.
