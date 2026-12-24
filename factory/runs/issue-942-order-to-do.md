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

Built: To do is built from the top; drag, Build next and `card order` change the order.
How to try: Factory page, drag a card in To do, or open one and pick Build next.

### Proof

Not proven: promise 14.

1. **Promise:** Under To do, a line says that Bolt starts at the top, in English, Italian and German, at computer and phone width.
   - **Did:** Opened the Factory page in each language at 1500 and 390 wide.
   - **Mocked:** the saved language choice, answered in the browser.
   - **Saw:** "Bolt starts at the top.", "Bolt comincia dall'alto.", "Bolt beginnt oben.", no sideways scrolling.
     ![en-phone](issue-942-check-en-phone.png)
     ![de-wide](issue-942-check-de-wide.png)
   - **Verdict:** Proven: seen in all three.

2. **Promise:** A card in To do is dragged to the top, middle and end, and moves at once; the order stays after a reload.
   - **Did:** Dragged with the mouse, reloading after each; also let go below the last card and between two cards.
   - **Saw:** Each new order showed at once, after the reload, and the same in `card list ready`.
   - **Verdict:** Proven, with the drop below the last card fixed while checking.
     ![drop-below](issue-942-check-drop-below.png)

3. **Promise:** When saving fails, the card goes back and the column says why, also when GitHub does not answer.
   - **Did:** Dragged a card while the save was answered with an error after 3 seconds.
   - **Mocked:** the save's answer, in the browser; the server's handling of a silent GitHub is in its tests.
   - **Saw:** It moved at once, went back, and the column said "Could not save the order: GitHub did not answer in time."
     ![failed](issue-942-check-failed.png)
   - **Verdict:** Proven: seen on screen.

4. **Promise:** A card Bolt takes while it is being dragged leaves To do, and the column says why.
   - **Did:** Loaded the page, moved the card to In progress with `card move`, then dragged it.
   - **Mocked:** the card was taken by a command, not by Bolt in that instant.
   - **Saw:** It moved, then left To do with "Could not save the order: #912 is not in To do."
     ![taken](issue-942-check-taken.png)
   - **Verdict:** Proven: seen on screen.

5. **Promise:** Build next is in the opened card's menu above Delete card, only for a card in To do, greyed out on the top card, and works with the keyboard and on a phone.
   - **Did:** Opened cards in To do, Review, Done and Building; pressed Enter on Build next; opened the menu at 390 wide.
   - **Saw:** The card went on top. On the top card it is greyed out ("Already first"); other columns have no Build next.
     ![menu-top](issue-942-check-menu-top.png)
     ![it-phone-menu](issue-942-check-it-phone-menu.png)
   - **Verdict:** Proven: clicked through.

6. **Promise:** A waiting card can be moved, still says what it waits for, and Build next says it goes first once that is done.
   - **Did:** Dragged #913, which waits for #912, and used Build next on it.
   - **Saw:** "Waits for #912" on the card; "Goes first once #912 is done." in the menu, also in Italian and German.
     ![menu-waiting](issue-942-check-menu-waiting.png)
   - **Verdict:** Proven: seen on screen.

7. **Promise:** Cards handed back with a hint show at their real place and keep their mark.
   - **Did:** Gave the stuck card #911 a comment, put it in To do, switched Bolt on.
   - **Saw:** #911 stayed at the bottom with "Hint sent".
     ![before-bolt](issue-942-check-before-bolt.png)
     ![en-phone](issue-942-check-en-phone.png)
   - **Verdict:** Proven: the real order, with the mark.

8. **Promise:** With one place free, Bolt takes the top card that waits for nothing.
   - **Did:** To do was #913 (waits), #914, #912, #911; switched Bolt on with the real Claude, then off.
   - **Saw:** Bolt took #914, not the waiting #913 above it nor the older #912; it reached Review.
   - **Verdict:** Proven: a real build.

9. **Promise:** A new order never stops a card that is being built.
   - **Did:** Used Build next on another card while #914 was building.
   - **Saw:** #914 stayed in Building and finished.
   - **Verdict:** Proven: it finished after the reorder.

10. **Promise:** Two people reorder at the same time: the last one counts, and no card is lost.
   - **Did:** Dragged in two tabs one after the other; ran two `card order --first` commands at once, three times.
   - **Saw:** The later save decided the order; all three cards were there each time.
   - **Verdict:** Proven: no card lost.

11. **Promise:** `card order --first` and `--after` change the order, `card list ready` prints it, and Kobble shows the same.
   - **Did:** Ran both commands and the refusals (a card not in To do, after itself, no place given), then Read it again.
   - **Saw:** The page and the list showed the same order; each refusal said why.
   - **Verdict:** Proven: same order in both.

12. **Promise:** An agent changes the order with the command when the owner asks.
   - **Did:** Asked a fresh Claude agent in the demo project: "I want the thanks note card to be built before the others."
   - **Mocked:** a subagent of the checker, told to use this branch's program in place of `npx software-factory`, which the demo does not have installed.
   - **Saw:** It read the factory skill, ran `card order 912 --first` and `card order 913 --after 912`, and explained that #913 waits for #912.
     ![agent](issue-942-check-agent.png)
   - **Verdict:** Proven: the order changed as asked.

13. **Promise:** A board that cannot order cards has no dragging and no Build next, and the command says so.
   - **Did:** Showed the page a board without ordering; ran the command against cards without it.
   - **Mocked:** a board without ordering: both real boards have it.
   - **Saw:** No card could be dragged, no Build next; the command said "This board's cards cannot be put in order."
     ![no-order](issue-942-check-no-order.png)
   - **Verdict:** Proven: both seen.

14. **Promise:** On a GitHub board, GitHub shows the same order as Kobble and `card list`, also after a reload.
   - **Did:** Ran the branch's GitHub tests against a stand-in; the copy has no real GitHub board.
   - **Saw:** The tests pass; GitHub itself was not seen.
   - **Verdict:** Not proven: needs a signed-in GitHub board.
   - **Look at:** The order of To do on your GitHub project.
   - **Try it:** Drag a card to the top of To do in Kobble, then open the project on GitHub.
   - **Should see:** The same card at the top of the column on GitHub, and still at the top in Kobble after a reload.

### Journeys

1. Reorder by drag, Build next and commands, with reloads (promises 2, 5, 6, 11). Console: only the expected refused saves.
2. Bolt switched on with a waiting card on top (7, 8, 9). Bolt is off again.
3. Failures and two people (3, 4, 10).
4. Languages and phone width (1, 5).

Made in the demo project: cards #912 to #915 (#915 is stuck: its builder session found no program with the new command).

### Fixed while checking

- Letting go below the last card (or between two) showed the line and then did nothing; the whole list now takes the drop (`todo-cards.tsx`).

### Later

- Sprocket (the page's assistant) says it cannot reorder cards and offers to move others to Backlog. The card asks for a command, not for Sprocket.
- Why a save failed stays in English in Italian and German, except "not in To do".

### Feature check limited

Needs a real GitHub board.

- GitHub shows the same order: drag a card to the top in Kobble and look at the project on GitHub.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** Reordering worked on the board kept on this computer, but not on a real GitHub board. If GitHub refuses the change, the card jumps back and says why. Try one drag after merging.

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
- Bringing main in: `i18n/resources.ts` clashed, a file every card with new
  words adds to; a candidate to split.

## Learnings

Knowledge base: the order's feature page, the list pattern (changing an
order), languages (a full words file) and the demo board lessons.
