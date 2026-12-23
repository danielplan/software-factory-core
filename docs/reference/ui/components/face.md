# Face

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: when does a kobold or a persona show, and how?

**Use it for:** A kobold speaks or works, or a persona is meant.

| Good                                    | Not                                                    |
| --------------------------------------- | ------------------------------------------------------ |
| Bolt's face beside Building 2 cards     | a robot icon                                           |
| Sieve's face on the stack it is reading | Sieve is currently analysing your signals, please wait |

- An agent at work is shown, not described: its face, what it is on, very little text.
- In lists and cards, draw only the face, never a body. No border or ring.
- A face stands free; where it can be pressed, hovering lifts it a little and a click opens the team's panel.
- Each kobold wears the hat of its job (`packages/dashboard/src/lib/kobolds.ts`). A resting one is asleep, eyes closed.
- A persona has a hat and a soft colour that never change. Someone no persona stands for is an empty grey tile.

**See:** `packages/dashboard/src/components/kobold-face.tsx`
