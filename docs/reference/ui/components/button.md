# Button

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: which button do I take, and what is on it?

**Use it for:** Any press that does something.

| Good                                  | Not                             |
| ------------------------------------- | ------------------------------- |
| one dark **Release 1.4.3** in the box | three dark buttons side by side |
| **Add interviews or notes**           | **+ Add**                       |
| **Hand off 2**                        | **Hand off all 2 ready**        |
| **Delete #12**                        | **Yes**, for a delete           |

- At most one filled button in a page, dialog or box. The others are white with a ring, or quiet (`ghost`).
- Blue only for the one button that adds or starts something on a page of lists. Never green.
- An icon before the words, the same for the same action everywhere: Play starts, Square stops, RotateCw restarts, Send hands off, Trash2 deletes, Plug connects, Download installs, Check saves.
- Only Cancel and the buttons of a simple yes or no dialog have none. A link button (`asChild`) puts its icon inside the link.
- An icon alone only when it is obvious. Otherwise add its words.
- One to three words that say what it does.
- On a row: [row actions](row-actions.md). While it runs: [waiting](../patterns/waiting.md).

**See:** `packages/dashboard/src/components/ui/button.tsx`
