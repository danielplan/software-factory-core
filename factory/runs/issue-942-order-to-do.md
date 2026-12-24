# Card 942: To do is built from the top, and the owner and agents can change its order

## Request

[Card #942](https://github.com/danielplan/software-factory-core/issues/942):
let the owner and agents reorder To do. The builder already took cards from the
top; nothing said so or let anyone change it.

## Plan and checks

The agreed plan on the card, built as written.

- `Cards.place(number, after)` (optional), filled by GitHub
  (`updateProjectV2ItemPosition`) and This computer (`order` on a card);
  `cards/order.ts` checks and calls it for the page and for `card order`.
- Page: the line under To do, native drag and drop, **Build next**, the real
  order for cards with a hint.
- No drag library: the platform has drag and drop, and touch and keyboard use
  Build next (row in the dashboard's `BLUEPRINT.md`).
- A refused order reads the board again, so a card taken meanwhile leaves To do.

## Reach

- Order of `cards.list()`: the builder's jobs (`decide.ts`), the Factory page,
  `card list`. Local cards now sort by `order`, then number.
- `factory-view.ts` no longer puts hinted cards first; the card keeps its mark.
- Factory cards gain `waitsFor` (To do only): a "Waits for #n" line.
- The Board gallery (X-6) holds the exploration board's cards, not the Factory
  board's, so it gets no case.

## Status

done

## Result

See the card's pull request. Screenshots of the running product (demo board on
this computer, two made-up additions: #912 and a dependency):

![To do after the command, waiting card](issue-942-command.png)
![Build next on a waiting card](issue-942-menu-waits.png)
![Saving fails](issue-942-failed.png)
![Card taken while dragged](issue-942-taken.png)
![Italian](issue-942-it-wide.png)
![German on a phone](issue-942-de-phone.png)
![Italian menu on a phone](issue-942-it-menu.png)
![English menu on a phone](issue-942-en-menu-phone.png)

## Review of the code

Read the whole diff with its callers. Tidied, with no new behaviour: the
words moved to `factory-order.json` under `factory.order.*` (like
`factory-history`); one `MoveCard` type and one `BOARD_PATH`; `messageOf` in
its own module; GitHub's two column functions are one (`putInStage`). Type
check, lint, dead code, borders and the tests near the change pass. Not opened
in a browser again: the keys are type-checked and the words test passes.

## Later

- The column head "In costruzione" wraps and "Come costruisce" is cut off at
  1400px (not from this card).
- A change made on the board outside Kobble shows with the next reading.
- Server refusals other than "not in To do" show in English, as elsewhere.
