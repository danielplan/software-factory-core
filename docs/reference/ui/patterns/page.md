# Page

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how is a page put together?

**Use it for:** A place to go to, with an address to share.

| Good                             | Not                                        |
| -------------------------------- | ------------------------------------------ |
| Auto-merge in the head of Review | Auto-merge in a settings menu for the page |

- The frame is shared: sidebar, then the page on the ground. On a phone the sidebar is a bar along the top.
- `PageHead` draws the title, one line about the page, and the buttons for the whole page at the right.
- A control sits where it acts. A setting for one column is in that column's head.
- Words in the head wrap on a phone. One line that cannot (long in Italian or German) widens the whole page and cuts off what is below; check `scrollWidth` there, not only the part you changed.
- Something made with one click has its button at the top right of its box, and the label says what comes out. With nothing to make, it is greyed out, with the reason beside it.

**See:** `packages/dashboard/src/components/layout/page-head.tsx`, `packages/dashboard/src/extensions/factory/review-settings.tsx`
