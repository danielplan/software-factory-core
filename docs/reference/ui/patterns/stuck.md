# Stuck, paused, failed

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what shows when work stopped?

**Use it for:** Work that doesn't go on by itself.

| Good                                                         | Not                               |
| ------------------------------------------------------------ | --------------------------------- |
| grey, Paused: the disk is full. Carries on by itself         | red, Could not finish             |
| Which address should the mail come from? with answers to tap | Needs attention                   |
| a bar above the board: 4 cards wait for you, a tile each     | a list of long boxes              |
| Something went wrong: Kobble tries again at about 14:05      | a card stuck after one failed try |

## Stuck: a person is needed

- One amber bar above the board, **Stuck**, only while a card waits, with how
  many wait for you. Tiles side by side on a wide screen, stacked on a phone.
- A tile says its kind, how long it has waited and the title. Nothing else.
- Four kinds, each an icon and a colour:

| Kind             | Icon           | Colour |
| ---------------- | -------------- | ------ |
| Your decision    | message circle | blue   |
| Needs something  | key            | amber  |
| Could not finish | circle with x  | red    |
| Out of sessions  | hourglass      | grey   |

- A tap opens a small popup: kind and number, the question, why in a sentence
  or two, the rest behind **Read more**, the ready answers (the suggested one
  first, softly blue and marked; a tap sends it), one line for your own words
  with **Send answer**, **Ask Sprocket** and **Close card**.
- An answered card leaves the bar at once and says "Your answer is with Bolt:
  …" on the board.

## Paused and failed

- Paused did not fail: calm grey, on the card in Building, one line on what it
  waits for. It is not in the bar.
- A failed try that is tried again is a pause, not a stop.
- Always the real reason, and what happens next.
- A question to a person is shown whole, never cut to a line.

**See:** `packages/dashboard/src/extensions/factory/stuck-bar.tsx`,
`stuck-popup.tsx`
