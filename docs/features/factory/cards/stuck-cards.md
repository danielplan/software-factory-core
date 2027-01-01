# Stuck cards

[Knowledge base](../../../index.md) · [Features](../../index.md) · [The Factory](../factory.md)

**Type:** Reference · Answers: when is a card stuck, what does the board show, and how does the owner answer?

A card is stuck only when a person is needed. It moves to Backlog with the
reason on it and shows in the **Your turn** bar above the board, where you answer
it or close it.

```mermaid
flowchart TD
  A[Bolt cannot go on] --> B[Backlog, in the Your turn bar]
  B -->|You answer| C[To do]
  B -->|Close card| D[Done]
```

## When a card gets stuck

- There is something for you to decide.
- Only a person can do something: a key, a login, an access.
- The [same thing failed three times](stuck-and-paused-cards.md#something-went-wrong).
- The checks stayed red after their rounds of fixing.
- Mimic still finds it broken after sending it back twice.
- A clash with main could not be settled.
- Bolt used all five sessions, or two in a row added nothing.
- The card's branch is open by hand in a folder that is not the factory's, also
  when it was opened after Bolt took the card.
- Its [plan still leaves a decision to you](ready-cards.md).
- [A newer decision overtook it](overtaken-cards.md):
  held before Bolt takes it.
- [Only Kobble can fix it](ready-cards.md#when-it-is-kobbles): held before Bolt
  takes it.

Something that only waits (a full disk, no internet, the AI's limit) is a
[pause](stuck-and-paused-cards.md), and the card stays in Building. What Bolt
did so far is saved ([working copies](../copies/build-copies.md)).

## What the Your turn bar shows

The red bar is there only while a card waits for you, the longest waiting
first. A tile says how the card stands, its number and title, and since when.

| In the bar                                    | A tap opens                                  |
| --------------------------------------------- | -------------------------------------------- |
| A stuck card, or one with an open question    | the question, with its answers               |
| A [merge that stopped](../merge-stops.md)     | its report, with **Merge again**             |
| A card in Review with **Needs you** or Broken | its report, with **Merge** and **Send back** |

A card that works and only waits for **Merge** is not in the bar. On the board,
a card in the bar has a red **Your turn** and no buttons.

### The report

What you get, what didn't go through and what that means, what nobody tried
yet, what works, and what Mimic suggests. **Details** opens the card's panel.
**Send back** opens a field, with Mimic's draft when something failed. **Merge**
does not ask again.

When a merge stops on red tests, on time, or on an error, Mimic reads the log
once and says it in plain words. Without an answer the fixed sentence stays.

A stuck card still in Building or Review is listed too, when Bolt's last word
on it is a stop.

With Bolt switched off, the bar shows the same cards, and you answer them as
usual: the card goes to To do, and Bolt starts it once he is on again.

## When you open a question

A stop that asks you nothing (a download, a broken install, an error of the
builder) has no answer box: one sentence, **Try again**, and the log behind
**Show details**.

A small popup shows the question, why in a sentence or two, and the rest behind
**Read more**. Then:

- **A ready answer:** a tap sends it. The pick of whoever asked is first, marked
  **Suggested**.
- **Your own words:** write them and press **Send answer**.
- **Let it try again:** for a card out of sessions, one that could not
  finish and offers no answer, or one held as Kobble's.
- **Ask Sprocket:** opens a conversation with Sprocket about the card.
  Once you agree on the words, Sprocket sends your answer.
- **Close card:** choose **Already done** or **Not needed**. The card is closed
  where it is tracked, says which, and moves to Done.
- **Take it back:** for a branch open by hand, only while that folder has
  nothing uncommitted. The folder lets go of the branch and the card moves to
  To do.

An answered card leaves the bar at once. The board shows "Your answer is with
Bolt: …" while Bolt has it. Moving a stuck card to To do yourself also hands it
back.

## For agents

| What      | Where                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| The rules | `packages/server/src/extensions/factory/builder/`: `stopping.ts`, `decide.ts` (`stuckOf`), `ask.ts`, `answer.ts`, `by-hand.ts` |
| Controls  | `builder/card-controls.ts` (Take it back, Close card), `board-work.ts` (`answer`)                                              |
| The page  | `packages/dashboard/src/extensions/factory/` (`turn-bar.tsx`, `turn-report.tsx`, `stuck-popup.tsx`, `stuck-close-card.tsx`)    |
| Words     | `packages/dashboard/src/lib/`: `your-turn.ts` (which cards, which lines), `stuck-view.ts` (reason, time)                       |

- The card gets the `factory: stuck` label.
- What Mimic says of a stop is made in `builder/halt-told.ts`.
- How it looks: [stuck, paused, failed](../../../design/patterns/stuck.md).
- **Tested:** `card-controls.test.ts` (Take it back, Close card),
  `your-turn.test.ts`, `card-stopped.test.ts`, `stuck-view.test.ts` and `card-view.test.ts` in the page; with Bolt off,
  `stuck-while-off.test.ts`.

### How a step ends

A step ends with one word (`done`) or a question (`ask`): see [the tools of a
step](card-page.md#the-tools-of-a-step). In a question:

- The first paragraph is the question, the second says why.
- The rest is behind **Read more**.
- A numbered list, if any, is the ready answers, each with one short line.

A problem of the project's or this computer's (a failed install, a program that
did not start) is also reported in the project's Signals.

A problem with Kobble itself goes to Kobble's public
[feedback board](../../everywhere/feedback-board.md) instead, only while sending
Kobble's problems is on. The agent then gives `kobble_title`, `kobble_what` and
`kobble_expected`, in general words. The code is in `builder/problem-signal.ts`.

**Why:** [take back a stuck card](../../../decisions/0071-the-owner-pauses-and-takes-back-cards.md), [Kobble's own problems](../../../decisions/0092-kobbles-own-problems-go-to-kobbles-repo-never-a-signal.md)
