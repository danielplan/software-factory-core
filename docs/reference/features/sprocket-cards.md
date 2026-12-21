# Sprocket's action cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: which of Sprocket's actions show as a card under its answer, and how does a card get there?

Two things Sprocket does show as a small card in its chat, under its answer,
styled like the [persona card](sprocket.md#what-extensions-plug-in): an icon,
what happened, a few words about it with no dot or separator, and **Open**.
Every other action stays words. A card has no Undo.

| Action                                                    | Title            | Second line      | Open goes to                  |
| --------------------------------------------------------- | ---------------- | ---------------- | ----------------------------- |
| A signal made (`add_exploration` parks an idea as signal) | Signal #212 made | the idea's title | `/signals/S-0212`             |
| A card paused (`pause_card`)                              | Card 87 paused   | the card's title | `/factory?open=87` (the card) |

The words are the page's (English, Italian, German: `support.did.*`), and the
number of a signal is the number in its id (`S-0212`). A card whose title
cannot be read shows without a second line.

## How a card gets there

Extensions never call the page; they plug in. The tool that did the thing
says so: a hand-off's answer (`Done.shown`) or a button's `shown`
(`support-plug.ts`, `support-buttons.ts`) gives what happened as data
(`support-shown.ts`: `{ kind: "signal", id, detail }` or
`{ kind: "paused", number, detail }`). It is given only once the action
worked: a refused press shows no card. Sprocket's talk keeps what was shown
during a turn and, when the turn ends, writes each as a fenced `did` block at
the end of its answer (also when the answer is empty or failed, since the
action happened). The chat draws each block as a card
(`persona-proposal.ts`, `action-card.tsx`); a block still being written is
left out, and a voice call does not read it aloud. Sprocket never writes a
block itself: its guide says to tell it in a line.

A new kind of card is a new `kind` in `support-shown.ts`, its words and its
icon in `action-card.tsx`, and a `shown` on the tool that does it.

## Checked

Tests: `support-buttons.test.ts` (the pause button names its card, only after
the press worked; the block's form), `support-tools.test.ts` (a parked idea's
card under the answer), `persona-proposal.test.ts` (reading the blocks),
`voice.test.ts`. Seen in the browser: the cards in the chat and Open reaching
the signal and the card.
