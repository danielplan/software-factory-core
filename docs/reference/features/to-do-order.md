# The order of To do

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: which card does the builder take next, and how is that changed?

**To do has one order, and it is the one the builder builds in.** There are no
priority levels beside it. It is the board's own order (on GitHub the
project's item order; on This computer the card's `order`, a new card last),
so Kobble, GitHub and every computer show the same.

## The rules

- The builder takes cards from the top, after builds that were interrupted
  (`builder/decide.ts`). It passes a card that waits for another; that card
  says "Waits for #883". A new order never stops a card being built.
- A card handed back with a hint keeps its mark and its place.
- The column says that the builder starts at the top.
- **Drag** a card up or down within To do (the browser's own drag and drop).
  It moves at once; when saving fails it goes back and the column says why,
  also for a card the builder took meanwhile (`todo-order.ts`).
- **Build next**, in the opened card's menu, puts a card of To do on top. It
  is greyed out on the top card, and the way to reorder on a phone or with
  the keyboard. For a waiting card it says "Goes first once #883 is done."
- An agent changes the order when the owner asks:
  `software-factory card order <number> --first` or `--after <number>`.
  `card list ready` prints the order.
- Both go through one optional call of a tracker's cards, `place` (the card
  right after another, or on top; `cards/cards.ts`, `cards/order.ts`). A
  tracker without it has no dragging and no Build next, and the command says
  so.
- An order changed outside Kobble (the command, GitHub) shows with the next
  reading of the board, or **Read it again**.

## What was checked

On the board kept on this computer: dragging to the top, middle and end,
Build next, both commands, a reload, a save that fails, a card taken while it
was dragged, computer and phone width, English, Italian and German. GitHub's
call is tested against a stand-in only.
