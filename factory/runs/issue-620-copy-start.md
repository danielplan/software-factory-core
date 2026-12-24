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

Checked in the demo project, through Try it, the builder and the System page. The
builder ran the real AI. The broken servers were made up for the check.

### Proof

Not proven: promises 1 and 7.

1. **Promise:** A start that times out shows the server's last lines on the card.
   - **Did:** Built card #912, which makes the Orders server print lines and never listen, and opened the card once it reached Review.
   - **Mocked:** a demo server that never answers.
   - **Saw:** The whole message is one run-on paragraph with raw `**` and ``` marks, the two server lines run into one, and it is cut off after "**Shop** (`shop`):". It is cut at 500 characters, so a server writing more than about two lines loses the last ones, which say what went wrong. Try it on card #900 shows the same kind of message correctly, line by line.
     ![The card](factory/runs/issue-620-card-912-open.png)
     ![The same on Try it](factory/runs/issue-620-try-900-result.png)
   - **Verdict:** Not proven: the card does not show the server's last lines.
   - **Look at:** The card in Review after its copy did not start
   - **Try it:** Build a card whose server never answers, then open the card
   - **Should see:** The server's last lines, one under the other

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
   - **Saw:** Tried twice. The output on the card is squeezed into the paragraph and the message is cut off.
     ![The card](factory/runs/issue-620-card-912-open.png)
   - **Verdict:** Not proven: the second half fails, see promise 1.
   - **Look at:** The card of a server that never answers
   - **Try it:** Build such a card, then open it
   - **Should see:** The server's own output, readable and complete

8. **Promise:** Two copies of a product with a declared second port both start, and both feature checks run.
   - **Did:** Built cards #913 and #914, each declaring the second port, while card #901's copy (also with it) stayed open through Try it. The demo builder takes one card at a time, so the two checks ran one after the other.
   - **Saw:** Both checks ran and reported the Shop's page opening; neither met a port problem.
     ![First card](factory/runs/issue-620-card-913.png)
     ![Second card](factory/runs/issue-620-card-914.png)
   - **Verdict:** Proven: both copies started and both checks ran beside a third.

### Change list

1. **Show the start failure on the card as written** (promises 1 and 7).
   - Where: the stopped turn goes `build-line.ts` (`ownStep`, `status: "setup"`) to `checkOutcome`, and `uncheckedResult` in `builder/check-result.ts` does `why.replace(/\s+/g, " ").slice(0, 500)`.
   - What: the card keeps the message's lines and code block, and the server's last lines are never what gets cut. A comment with the full message and a short "could not look" line would do; the board tile and the "What to try" steps should not carry the whole log (today the text appears as the tile's text, the step, its "What to do" and "Not seen working").
   - Evidence: promise 1's steps and picture; Try it (#900) shows how it should read.
2. **Docs:** `docs/reference/features/copy-start.md` says the step stops and the owner's answer resumes at the check. In the run above (card #912) the card went on to Review marked not proven. Say what happens there.

### Journeys

1. **A card whose server never answers** (#912): built with the builder, ended in Review with "3 not seen". Findings in the change list.
2. **Try it on a card whose server never answers** (#900): the page showed "It could not start", both parts and the server's lines.
3. **Two copies with a second port** (#901, #902), then a clash (#901): as in promises 4 to 6.
4. **System page, a server that never gets healthy:** the card on the part said why, with Technical details.
5. **Two builder cards with a second port** (#913, #914): as in promise 8.

No console errors seen that came from the change.

### Later

- The start message ends "then press Try again", also where the button is called Try it (the card, the Try it page).
- On the Try it page the message speaks of "check the feature ... so the check did not run", though the person pressed Try it.
- A card whose check could not start has no button that only runs the check again; "Send it back" builds again.
- Why the server was slow in the original report is still unknown.

## Fixes after the feature check (2026-12-24)

- A start failure at the feature check is a `not-started` comment, shown in
  full in the card's history (`card-history.tsx`, `IN_FULL`); the check's
  line only points to it. Long code lines scroll sideways.
- Seen with a sample comment posted on demo card #900
  (`issue-620-card-comment.png`, `-narrow.png`), not after a real start
  failure through the builder.
- `copy-start.md` now says the card goes on to Review marked not proven.
- The "Later" points above (button names, no check-only retry) are not done.
