# Card

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what does a card in a list or on a board show?

**Use it for:** One thing among others: a signal, a piece of work, a persona.

| Good                              | Not                                          |
| --------------------------------- | -------------------------------------------- |
| a red bug icon, its name on hover | the word Bug on every card                   |
| title and one short line          | title, reason, source, date and three labels |

- Only what helps to choose it: its type as an icon, its title, at most one short line. The full story is there when it is opened.
- The type is an icon, its name in a tooltip. Icons side by side share one style.
- Show the thing itself where there is a picture of it.
- A special state gets a [status sign](status-sign.md); a normal one gets nothing.

**See:** `packages/dashboard/src/extensions/factory/board-card.tsx`, `packages/dashboard/src/extensions/signals/thing-row.tsx`
