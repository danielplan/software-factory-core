# List

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how do many things show together?

**Use it for:** Signals, releases, extensions, anything there are several of.

| Good                                            | Not                     |
| ----------------------------------------------- | ----------------------- |
| 12 new signals, as one stack                    | twelve unsorted rows    |
| a persona's name and one line, a click opens it | a list of forms to edit |

- Each thing is its own [card](../components/card.md), with a gap between them. Groups fold, and an empty group is not shown.
- A group folds away and back in 200 ms (`grid-template-rows`), and a folded one is out of the keyboard's reach too (`inert`).
- Unsorted things are one pile with a count: a person only needs to know there are many.
- No counts anywhere else, such as in filter chips.
- An overview is read-only. A click opens the thing, in place or in a [side panel](../components/side-panel.md).

## A list whose order can be changed

- Say under its name what the order means ("Bolt starts at the top.").
- A card is dragged within the list, and a line shows where it will land. A button does the same for touch and keyboard ("Build next"), greyed out on the top card.
- It moves at once. When saving fails it goes back, and the list says why under its name.

**See:** `packages/dashboard/src/extensions/signals/sieve-things.tsx`, and for the order `packages/dashboard/src/extensions/factory/todo-cards.tsx`
