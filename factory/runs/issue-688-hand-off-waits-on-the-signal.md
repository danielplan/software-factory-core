# #688 Sieve animation on Signals is too slow when a signal is handed off

Card: https://github.com/danielplan/software-factory-core/issues/688

## The agreed plan

Hand off and Dismiss keep the signal where it is, working ("Handing off…", the X spinning, the other
buttons resting), and it slides into Done only once the card exists: no empty gap. Hand off N bugs: all
say so and leave together; on a failure the ones with a card leave. Explore does not wait. Leaving and
returning shows the same; Kobble's server knows what is being worked on, so no second card.

## Plan and checks

- Server: working, refusal of a second press, failure, batch (`server/test/sort-working.test.ts`).
- Unit: which signals slide away (`dashboard/test/signals-leaving.test.ts`).
- Browser, slow and failing card-making: one signal, all bugs, Dismiss, leave and return, Explore.

## Reach

Signals page (rows, Hand off N bugs, Done, the source chips), `GET /api/kobble/signals` (`working`, and
the signals of working things), Sieve's run (unchanged), the signal's own page (`/signals/<id>`, its Fix
is not part of this). Sidebar and Home counts use the new signals only. No board cards.

## Done

- Server: `working.ts`, `POST /api/kobble/signals/group/handoff-all`, `working` in the view.
- Page: `use-thing-act.ts`, `thing-leaving.tsx`, `leaving.ts`; a failure is said also after leaving
  (`said.ts`); slide and close in 0.25 s (`motion.css`).
- Temporary slow and failing card-making was added for the browser checks and removed.

## Later

- When the last new signal is handled, the page changes to "all quiet" at once, without the slide or Done.

## Refactor review

Reviewed: the server's working set and its callers (sorter, view, routes, the batch hand-off), and the
page's row, header button, slide-away and message.

- The card page's "Where it lives" now names the page's new files.
- Kept as they are: the row's spinner follows the page's usual `LoaderCircle`; the pills were plain
  buttons before. `leaving.ts` stays apart from its component so it can be tested without a page.
- Checked by reading; no code changed, so the earlier checks still stand.
- Later: Go through them, pressed while Hand off N bugs runs, can take a signal that already has its card
  off the page before the run ends.

- For the factory core: when an action on a row takes long, keep the row, say what it is doing and let it
  leave once done; let the server hold what is being worked on, so leaving the page loses nothing.

## Screenshots

![One signal handing off](issue-688-handing-off.png)
![All bugs handing off](issue-688-all-bugs.png)
![A failed hand-off says why](issue-688-failed.png)
![Dismiss waiting on a phone](issue-688-dismissing-phone.png)

## Result

A signal handed off or dismissed now stays where it is, saying it is working, and slides into Done
once its card exists. Explore leaves at once, as before.

### Proof

It works as intended: all 10 promises proven.

Card-making in the demo is instant, so for promises 2 to 6 and 8 to 10 it was slowed (4 to 12
seconds) or made to fail by a temporary change to the "This computer" board, removed afterwards. The
board stands in for a slow GitHub; the page and the server's handling were the branch's own. The
signals were grouped by the real Sieve.

1. **Promise:** Handing a signal on does not hold the team up.
   - **Did:** With card-making as it is, pressed Hand off on "The Pay button does nothing", then opened its card.
   - **Saw:** The signal was gone, slide included, 385 ms after the press; card #908 was on the board (after the Factory page's refresh button).
     ![the card](factory/runs/issue-688-check-card.png)
   - **Verdict:** Proven: under half a second from press to done.
2. **Promise:** After Hand off the signal stays where it is, its button says "Handing off…" with a spinner and its other buttons rest.
   - **Did:** Pressed Hand off with slow card-making.
   - **Mocked:** Card-making slowed.
   - **Saw:** The row stayed in place with "Handing off…" and a spinner; Explore, Try again and ✕ were off.
     ![before](factory/runs/issue-688-check-before.png)
     ![waiting](factory/runs/issue-688-check-waiting.png)
   - **Verdict:** Proven.
3. **Promise:** It slides out and appears under Done only once the card exists, with no empty gap.
   - **Did:** Watched the row frame by frame until it left.
   - **Mocked:** Card-making slowed.
   - **Saw:** The row stayed until the answer, then shrank and closed in about a quarter second; "Card #908" was under Done. When it is the only signal left, the page turns to its empty view instead, with no Done list, as the page already did (see Later).
     ![after](factory/runs/issue-688-check-after.png)
   - **Verdict:** Proven: no gap while waiting.
4. **Promise:** With Hand off N bugs all of those signals say "Handing off…" and leave together when the run ends.
   - **Did:** Pressed Hand off 2 bugs; looked again after the first card was made and before the second.
   - **Mocked:** Card-making slowed.
   - **Saw:** Both rows said "Handing off…" at both moments, then both were under Done (#908, #909).
     ![midway](factory/runs/issue-688-check-all-midway.png)
     ![done](factory/runs/issue-688-check-all-done.png)
   - **Verdict:** Proven.
5. **Promise:** On a failure in that run the ones with a card leave, the rest stay and it says why.
   - **Did:** Pressed Hand off 2 bugs with the second card failing, left for Factory and came back.
   - **Mocked:** The second card made to fail.
   - **Saw:** Both still said "Handing off…" on return; then the Pay signal was under Done, the basket one stayed with its buttons back and the reason was shown.
     ![returned](factory/runs/issue-688-check-all-returned.png)
     ![failed](factory/runs/issue-688-check-all-failed.png)
   - **Verdict:** Proven.
6. **Promise:** Dismiss waits the same way: the ✕ spins and the others rest.
   - **Did:** Pressed ✕ on a signal that came from an issue, left the page and returned.
   - **Mocked:** The board's comment slowed.
   - **Saw:** The ✕ spun and Explore was off, also on return; then the signal was under Done as Dismissed.
     ![dismissing](factory/runs/issue-688-check-dismissing.png)
     ![dismissed](factory/runs/issue-688-check-dismissed.png)
   - **Verdict:** Proven.
7. **Promise:** Explore does not wait: the signal leaves at once, as the exploration opens.
   - **Did:** Pressed Explore on "The shop has no dark look".
   - **Saw:** The row was gone 45 ms after the click returned, the exploration's chat opened and Done listed X-7.
     ![explored](factory/runs/issue-688-check-explored.png)
   - **Verdict:** Proven.
8. **Promise:** Leaving Signals and coming back mid-way, the signal still says it is working and its buttons stay off until done.
   - **Did:** Pressed Hand off, went to Factory, came back, then reloaded the page too.
   - **Mocked:** Card-making slowed.
   - **Saw:** "Handing off…" both times with the buttons off, then one card under Done.
     ![returned](factory/runs/issue-688-check-returned.png)
   - **Verdict:** Proven.
9. **Promise:** A second press makes no second card.
   - **Did:** Opened Signals in two tabs and pressed Hand off on the same signal in both at once.
   - **Mocked:** Card-making slowed.
   - **Saw:** The second tab's button was already "Handing off…" and could not be pressed; Done had one card (#908).
     ![second tab](factory/runs/issue-688-check-second-tab-done.png)
   - **Verdict:** Proven.
10. **Promise:** If Hand off or Dismiss fails, the signal stays, its buttons come back and it says why.
    - **Did:** Made each fail; for Hand off also left the page before the failure and came back.
    - **Mocked:** Card-making and the board's comment made to fail.
    - **Saw:** The row stayed, all its buttons worked again and a message gave the reason, also after coming back.
      ![hand off failed](factory/runs/issue-688-check-failed.png)
      ![failed while away](factory/runs/issue-688-check-failed-away.png)
      ![dismiss failed](factory/runs/issue-688-check-dismiss-failed.png)
    - **Verdict:** Proven.

### Journeys

1. **Hand off one signal, fast, slow and failing** (promises 1 to 3, 8 to 10). The only console errors were the 409 answers of the made-up failures.
2. **Hand off 2 bugs, succeeding and failing halfway** (promises 4 and 5).
3. **Dismiss and Explore** (promises 6, 7 and 10).
4. **German on a phone's width with reduced motion, and Italian.** "Wird übergeben…" and "Passaggio in corso…" showed, nothing scrolled sideways, and the spinner stood still under reduced motion. On a phone the buttons show icons only, as before, so the spinner alone says it is working. Kobble's page has no dark theme, so there is none to check.
   ![German on a phone](factory/runs/issue-688-check-de.png)
   ![Italian](factory/runs/issue-688-check-it.png)
5. **The last new signal handed off** (in reach): it waits as "Handing off…", then the page shows its empty view.
   ![last signal gone](factory/runs/issue-688-check-last-done.png)

### Try it

- **Open:** /signals

### Later

- Handing off with a real GitHub board was not tried; a slowed and failing local board stood in.
- When the last new signal is handled, the page turns to its empty view at once, without the slide or the Done list.
- Reloading the whole page mid-way, then a failure: the buttons come back, but the reason is only shown to the page that pressed (not checked after a full reload).
