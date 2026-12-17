# Card #690: Explorations start in the chat, canvas only when needed

Card: https://github.com/danielplan/software-factory-core/issues/690

## Plan (from the card)

A new exploration opens as Doodle's chat in Sprocket's window (the big window, not the bar), with no canvas.
The dock goes to the canvas page the first time a drawing, a choice or a prototype appears while the team is in the chat.
New exploration, Explore on a signal and Explore on a waiting idea all join the window the same way.
A question shows once (a message never restates it, also loosely), and a tapped answer shows loading until the question folds.
No new service or tool.

## Decisions

- The exploration folder X-41 is not in this copy; the card text settles what the drawing marks "OPEN: when the canvas opens":
  the first drawing, choice or prototype.
- A page-started exploration joins the window with a client-side event (`lib/join-exploration.ts`, like `ask-support.ts`);
  Sprocket's hand-over keeps coming from `support.joined`. The dock jumps to the canvas only for the first kind
  (Sprocket's hand-over keeps its plan strip and stays in the window "as before").
- The server marks the exploration as planned in the window (`InWindow`) and gives Doodle its first look, through
  one route on the explorations service (`in-window`), so Doodle hears where the team is.

## Status

Started.

## Plan and checks

1. `withoutQuestion` hides a restated question loosely (case, punctuation, bold); words that are not the question stay (unit test).
2. Choices show the tapped answer loading, others disabled, until the question folds (unit test of the state; look in the browser).
3. A pure rule for the dock: when does it jump to the canvas (unit test).
4. Join event: New exploration, Explore on a signal and on a waiting idea join the window (big size), no navigation (unit test of the event; browser).
5. Server: `in-window` route marks the window and starts Doodle when there is an idea (server test).

## Reach

- `withoutQuestion` is used by `talk-messages.tsx` only (canvas chat and the window's chat).
- `Choices` is also used by Sprocket's chips (`features/support/chips.tsx`) and the fix dialog's own `Choices`: the new prop is optional.
- `DockProps` is the extension API between core and the explorations extension: one optional field added.
- Other places that navigate to a new exploration: Home's waiting card (`talkItThrough`), setup's step action, Sieve's done list.

## Later

## Result
