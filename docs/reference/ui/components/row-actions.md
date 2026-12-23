# Row actions

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what can a person do on a row without opening it?

**Use it for:** Actions that repeat on every row or card of a list.

| Good                                                       | Not                             |
| ---------------------------------------------------------- | ------------------------------- |
| a white **Update** on each row, one **Update all 3** above | a dark **Update** on every row  |
| **Hand off 3 bugs**, once, at the top                      | **Hand off all** in every group |

- Light: the first action a small grey pill, the others outlined, a round X to throw away. Also when only one row has one.
- Always visible, never only on hover. On a phone they shrink to their icons.
- An action for all items is offered once for the whole page, and says how many.

**See:** `packages/dashboard/src/extensions/signals/thing-quick.tsx`, `packages/dashboard/src/extensions/signals/sieve-bits.tsx`
