# Card #620: a copy that does not start says why

Card: https://github.com/danielplan/software-factory-core/issues/620

## Plan and checks

The card's agreed plan.

1. A start that times out shows the server's last lines, and says whether its
   port ever opened (`launcher/src/start-part.ts`). Check: launcher test.
2. A failed start of the copy's products is tried once more
   (`builder/copy-servers.ts`). Check: a server that never answers is tried
   twice and its own output is in the message.
3. A product declares extra ports (`extraPorts` in `product.json`), each a
   setting name and its usual port; a copy gives each its own. Check: two
   copies of such a product run at once.
4. A clash names the port and the folder, for extra ports too. The main port
   already did (`takenByAnotherCopy`). Check: launcher test.

## Reach

- `Part` gets `extraPorts`; `envOf` fills `{port:<id>:<SETTING>}`.
- The builder's session gets the extra ports' settings with the copy settings.
- Every start through `openOwnedScreens` retries: Implement, the feature check,
  a try-out, a card's Try it.
- The System page shows the longer problem text as written; titles unchanged.

## Where it stands (2026-12-24)

- All four steps are built and the latest main is merged in.
- The owner's later comment (a fixed port held from another folder, S-0011) is
  answered by the plan's steps 3 and 4: main ports already moved per copy,
  declared extra ports now do too, and a clash names the port and folder.
  A port a program opens without declaring it still cannot be moved.
- Not seen on screen: a start that times out, on the System page or a card
  (launcher and server tests cover the text).

## Refactor review

Looked at the diff against its callers (the steps that start a copy's products,
`productSettingsOf`, the two places that move ports). No new library and no file
past a limit. One cleanup: the launcher tests take `freePort` straight from
`fixtures/waiting.ts`, not handed on by `fixtures/parts.ts`.

## Result (feature check, 2026-12-24)

A start that fails now says why: which part did not answer, whether its port
opened, and the last lines it wrote. It is tried once more first, a second port
can be declared so that copies do not meet, and a clash names the port and the
folder.

To try it: build a card whose server never answers, wait until it reaches
Review, then open its Activity tab, under "The copy did not start".

Checked in two rounds in the demo project, through the builder (real AI), Try it
and the System page. The broken servers were made up. Promises 1 and 7 were
checked again after the fix; 2 to 6 and 8 are from the first round, and the
code behind them has not changed since.

### Proof

It works as intended: all 8 promises proven.

1. **Promise:** A start that times out shows the server's last lines on the card.
   - **Did:** Built card #912, which makes the Orders server print 31 lines and never listen. Once in Review, opened the card, then its Activity tab, at desktop and phone width.
   - **Mocked:** a demo server that never answers.
   - **Saw:** Under "The copy did not start", the message with its lines as written: the first 5, a "…", then the last 10, ending "Error: the database orders_shop refused the connection on port 5432 (last line)". Long lines scroll sideways. The card's short line on the board points to this comment.
     ![The history](factory/runs/issue-620-activity.png)
     ![The server's lines](factory/runs/issue-620-activity-end.png)
     ![On a phone](factory/runs/issue-620-activity-narrow.png)
     ![The board](factory/runs/issue-620-tile.png)
   - **Verdict:** Proven: the last line is there, after a real failed start.

2. **Promise:** It says whether the server's port ever opened.
   - **Did:** Card #912 (a server that never listens). Then, on the System page, started an Orders server that listens but never says it is healthy.
   - **Mocked:** demo servers.
   - **Saw:** "Its port 20599 never opened." on the card, and "Its port 3000 opened, but /health never answered." on the System page, with the server's line under Technical details.
     ![System page](factory/runs/issue-620-system-details.png)
   - **Verdict:** Proven: both cases are said in words.

3. **Promise:** The factory tries a failed start once more by itself.
   - **Did:** Watched card #912's feature check, and Try it on card #900.
   - **Saw:** "Shop did not answer, tried twice"; the check step took 6 minutes, two waits of 180 seconds. No one pressed anything.
     ![Try it](factory/runs/issue-620-try-900-result.png)
   - **Verdict:** Proven: it was tried twice before the factory gave up.

4. **Promise:** A product can ask for a second port of its own in each copy, declared in its settings.
   - **Did:** Declared `METRICS_PORT` 9100 for Orders and pressed Try it on cards #901 and #902.
   - **Mocked:** a made-up second port in the demo product.
   - **Saw:** Both Shops opened, on addresses 20598 and 20698, and each copy's second port answered on its own number (20597 and 20697).
     ![First copy](factory/runs/issue-620-two-copies-1.png)
     ![Second copy](factory/runs/issue-620-two-copies-2.png)
   - **Verdict:** Proven: two copies, two different second ports.

5. **Promise:** A port clash names the port and the folder holding it.
   - **Did:** Made the demo project's own Orders server hold port 20597, started it on the System page, then pressed Try it on card #901.
   - **Mocked:** the program holding the port.
   - **Saw:** "Address 20597 is used by a program from another folder ... runs in .../build-demo-server/orders."
     ![The clash](factory/runs/issue-620-clash.png)
   - **Verdict:** Proven: port and folder are both named.

6. **Promise:** The factory never stops another folder's program.
   - **Did:** After the clash above, asked the program holding the port again.
   - **Saw:** It still answered.
     ![The clash](factory/runs/issue-620-clash.png)
   - **Verdict:** Proven: it was left running.

7. **Promise:** A copy whose server never answers is tried twice, and the card shows the server's own output.
   - **Did:** Card #912, as in promise 1.
   - **Mocked:** a demo server that never answers.
   - **Saw:** "Shop did not answer, tried twice"; the check step took 6 minutes, two waits of 180 seconds. The server's own lines are on the card.
     ![The history](factory/runs/issue-620-activity.png)
     ![The server's lines](factory/runs/issue-620-activity-end.png)
   - **Verdict:** Proven: tried twice, and its output is on the card.

8. **Promise:** Two copies of a product with a declared second port both start, and both feature checks run.
   - **Did:** Built cards #913 and #914, each declaring the second port, while card #901's copy (also with it) stayed open through Try it. The demo builder takes one card at a time, so the two checks ran one after the other.
   - **Saw:** Both checks ran and reported the Shop's page opening; neither met a port problem.
     ![First card](factory/runs/issue-620-card-913.png)
     ![Second card](factory/runs/issue-620-card-914.png)
   - **Verdict:** Proven: both copies started and both checks ran beside a third.

### Journeys

1. **A card whose server never answers** (#912): built with the builder, ended in Review. Board tile, card, Activity tab, then a phone width. No console errors.
2. **Another card's history** (#902, in reach): shows its one line as before.
3. **Try it on a card whose server never answers** (#900, first round): "It could not start", both parts and the server's lines.
4. **Two copies with a second port** (#901, #902, first round), then a clash (#901).
5. **System page, a server that never gets healthy** (first round): the part said why, with Technical details.
6. **Two builder cards with a second port** (#913, #914, first round).

### Later

- The start message ends "then press Try again", also where the button is called Try it.
- On the Try it page the message speaks of "check the feature ... so the check did not run".
- A card whose check could not start has no button that only runs the check again; "Send it back" builds again.
- In Kobble the message is under Activity, while the card's line calls it "a comment on this card".
- The card's "What to try" step for this case repeats the same sentence as its title and its "What to do".
- Why the server was slow in the original report is still unknown. The new output should show it next time.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** All 8 points were seen working, with made-up broken servers in the demo.

## Fixes after the feature check (2026-12-24)

- A start failure at the feature check is a `not-started` comment, shown in
  full in the card's history (`card-history.tsx`, `IN_FULL`); the check's
  line only points to it. Long code lines scroll sideways.
- Seen with a sample comment posted on demo card #900
  (`issue-620-card-comment.png`, `-narrow.png`), not after a real start
  failure through the builder.
- `copy-start.md` now says the card goes on to Review marked not proven.
- The "Later" points above (button names, no check-only retry) are not done.

## Learnings

- Fixed while recording: `claim.ts` had its own list of report notes without
  `not-started`, so that comment would have let go of the card's claim. It now
  uses `REPORTS` from `protocol.ts` (test in `claim.test.ts`).
- Written down: the demo-board lesson (trying a builder's note), the side
  panel's UI page and the reading-the-board lesson.

## Checks, round 1

Two tests depended on the computer's state; both pass alone before the fix.
`copy-start-again.test.ts` took low copy places, so it met another running
copy's ports (now from 61 up, and `ownPorts()` for named ports).
`try-it-run.test.ts` had 15 ms of slack on its idle timer (times widened, same
assertions).
