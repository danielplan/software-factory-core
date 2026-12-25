# Stuck cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: when is a card stuck, what does the board show, and how does the owner answer?

A card is stuck only when a person is needed: there is something to decide,
something only a person can do (a key, a login), the same thing went wrong
three times, or the builder used its sessions up. The builder says why on the
card, labels it `factory: stuck` and moves it to Backlog. Something that only
waits (a full disk, no internet, the AI's limit, a failed try) is a
[pause](stuck-and-paused-cards.md), and the card stays in Building.

## The bar

The board judges its cards only while Bolt (or Sprocket on the cards) is
switched on, so the bar fills only then.

While a card waits, an amber **Stuck** bar is above the board with how many
wait for you, one tile each: its kind, how long it has waited and its title
(`stuck-bar.tsx`). Wide screens put the tiles side by side, a phone stacks
them. A stuck card the board still keeps in Building or Review is listed too,
when the builder's last word on it is a stop.

| Kind                    | When                                                  |
| ----------------------- | ----------------------------------------------------- |
| Your decision (blue)    | the agent asked `decide`, or an older question        |
| Needs something (amber) | the agent asked `need`: a key, a login, an access     |
| Could not finish (red)  | it asked `cant`, or the same thing failed three times |
| Out of sessions (grey)  | it used its five sessions                             |

## The popup

Tapping a tile opens a small popup (`stuck-popup.tsx`): the kind and number,
the question, why in a sentence or two, the rest behind **Read more**, the
ready answers (the asker's pick first, marked **Suggested**; a tap sends it),
a field for your own words with **Send answer**, **Ask Sprocket** and **Close
card**. A card out of sessions, or one that could not finish and offers no
answer, has **Let it try again**.

An answered card leaves the bar at once and says "Your answer is with Bolt: …"
on the board while the builder has it. Moving the card to To do on the board
hands it back the same way.

- **Ask Sprocket** opens Sprocket's conversation about the card: Sprocket
  looks at the card and its branch, and sends the agreed answer on.
- **Close card** closes it where it is tracked, as **Already done** or **Not
  needed**, with a line on the card saying which, and moves it to Done.
- A card whose branch is open by hand in a copy outside the factory's says
  where. **Take it back**, shown only while that copy has nothing uncommitted,
  detaches that copy at its commit and moves the card to To do
  ([decision 0071](../../decisions/0071-the-owner-pauses-and-takes-back-cards.md)).

Unfinished work is saved ([the builder's working copies](build-copies.md)). A
plan that still leaves a decision to the owner puts its card here before the
builder takes it: [ready cards](ready-cards.md).

## How a step ends

With one word (`done`) or a question (`ask`): [the tools of a
step](card-page.md#the-tools-of-a-step). A question's first paragraph is the
question, the second says why, the rest is behind Read more, and a numbered
list, if there is one, is the ready answers, each with one short line.

A factory problem of the project's or this computer's (a missing program, a
failed install) is also reported in the project's Signals. One with Kobble
itself (the agent then gives `kobble_title`, `kobble_what` and
`kobble_expected`, in general words) goes to Kobble's public
[feedback board](feedback-board.md) instead, only while sending Kobble's
problems is switched on
([decision 0092](../../decisions/0092-kobbles-own-problems-go-to-kobbles-repo-never-a-signal.md)).

## Where it lives

`packages/server/src/extensions/factory/builder/` (`ask.ts`, `answer.ts`,
`stopping.ts`, `problem-signal.ts`); the page:
`packages/dashboard/src/extensions/factory/` (`stuck-bar.tsx`,
`stuck-popup.tsx`, `stuck-kind.tsx`, `stuck-close-card.tsx`) and
`lib/stuck-view.ts`. How it looks: [stuck, paused,
failed](../ui/patterns/stuck.md).
