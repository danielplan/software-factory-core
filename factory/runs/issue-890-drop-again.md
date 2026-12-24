# Doodle can drop an exploration when you say so (again)

Card: [#890](https://github.com/danielplan/software-factory-core/issues/890)

## Plan and checks

As on the card: bring back the work of
[card 878](issue-890-first-build-under-878.md), taken back out because main
failed after it, so that main passes. Checks: its tests, the Expert's test
that failed on main, and one run with the real Doodle.

## Reach

As in card 878's run file.

## Built

- The revert `ee6a068e` reverted; two lesson pages clashed and keep both sides.
- Why main failed: the test asks `localhost`, and a stranger on `::1` with the
  same port number answered (406). Cards 852 and 939 made the tests try IPv4
  first, after that merge, so no code here changes for it. Tried with two small
  servers on one port: IPv6 first got 406, IPv4 first the right answer. What
  the stranger was on that run was not seen.

## Tried

Type check, lint and the docs checks pass. The Doodle, Expert, chat,
exploration, prototype and hand-off tests pass (4 Expert tests are skipped by
`ASKS_ABOUT_BUSINESS`). The full verify is the factory's.

Refactor: reviewed the callers of `removeAll` and `dropExploration`, and how
words sent by a tap (card 877, merged after card 878) reach `drop`: they are
the team's message with the picked label in it, so the tool accepts them (read
in the code, not tried live). Unused code, copy-paste, border and format checks
pass; no change. Later: `prototypes/mode.ts` (397 lines),
`explorations/prototypes.ts` (395) and `actions.ts` (391) are close to the
limit.

Real Doodle on the demo's X-2: dropped on the team's words, gone from "Being
explored" (`issue-890-after-drop.png`). Before the copy's server was restarted
it had no drop tool yet.

## Result

Doodle can drop an exploration when you say so: you pick "Drop it" or say it
in your own words. It does what the Drop button does. When that fails, the
exploration stays open and Doodle says so.

### Try it

- **Open:** /explorations
- **Set up:** an exploration with the idea "Show a dark mode".

### Proof

It works as intended: all 11 promises proven.

Checked in the copy with the real Doodle, in the demo project.

1. **Promise:** Picking "Drop it" drops the exploration, and Doodle says so in one short sentence with what was found.
   - **Did:** On X-1 (A and B made) picked "Yes, drop it" among Doodle's answers.
   - **Saw:** "X-1 is dropped and its prototypes are gone; what we found is that the shop's code has no basket or payment step yet, and the conversation is kept."
     ![Before the pick](factory/runs/issue-890-check-before-drop.png)
     ![After](factory/runs/issue-890-check-last-message.png)
   - **Verdict:** Proven: dropped, one sentence, with the findings.

2. **Promise:** Saying it in your own words drops it too.
   - **Did:** On X-3 wrote "ok, bin this whole exploration, we're not doing it."
   - **Saw:** "The exploration is dropped; all we did was try one start-page line, \"Your order went through\", and nothing gets built."
     ![Own words](factory/runs/issue-890-check-own-words.png)
   - **Verdict:** Proven: dropped without the word "drop".

3. **Promise:** It shows as Dropped, with the finished ones, its conversation kept.
   - **Did:** Opened Explorations, unfolded the finished ones, opened X-1 again.
   - **Saw:** X-1 listed as Dropped below the open ones; the whole conversation is there.
     ![The finished ones](factory/runs/issue-890-check-done-list.png)
   - **Verdict:** Proven.

4. **Promise:** Its prototypes stop and their copies are gone.
   - **Did:** Had prototype B of X-1 running, then dropped through Doodle (promise 1).
   - **Mocked:** `node_modules/` added to the demo's local ignore list for the check (as a real project has it, else every copy counts as changed); taken out again.
   - **Saw:** Its address stopped answering, the copies' folder was gone, the branches stayed.
   - **Verdict:** Proven.

5. **Promise:** A prototype taken off the board first, then the exploration dropped: no error, nothing runs, the copy is gone.
   - **Did:** Had Doodle build prototype A on X-3, asked it to take A off the board and keep the exploration, then dropped it (promise 2).
   - **Saw:** "Prototype A is off the board; the exploration stays open": its address stopped answering, the copy stayed. After the drop, no error and no copy.
     ![Off the board](factory/runs/issue-890-check-removed.png)
   - **Verdict:** Proven.

6. **Promise:** The Drop button and Doodle leave the same state.
   - **Did:** On X-6, with its prototype running, pressed Drop.
   - **Saw:** Back on the list with one more dropped; the address stopped answering, the copy was gone, the branch kept.
     ![After the button](factory/runs/issue-890-check-button.png)
   - **Verdict:** Proven.

7. **Promise:** When dropping fails, the exploration stays open and Doodle says so and names the Drop button.
   - **Did:** On X-1 picked "Drop it" while a folder of its copy could not be deleted.
   - **Mocked:** a locked folder inside prototype A's copy, unlocked afterwards.
   - **Saw:** "It's not dropped yet: closing it failed on my side, so X-1 is still open. Please press the Drop button at the top of the page." The Drop button was there.
     ![Failed drop](factory/runs/issue-890-check-failed.png)
   - **Verdict:** Proven.

8. **Promise:** Doodle never says something is done that did not happen.
   - **Did:** Looked at the failed drop (promise 7) and a refused one (promise 9).
   - **Saw:** No "Dropped the exploration" step line on either, and Doodle's words say it is still open.
   - **Verdict:** Proven.

9. **Promise:** Without the team's word nothing is dropped: Doodle may suggest it, and the tool refuses.
   - **Did:** On X-1 said I was not sure it was worth building and asked for choices. On X-2 asked Doodle to call the tool with a sentence of its own.
   - **Saw:** X-1: "Drop it" offered as a choice, exploration left open. X-2: it sent "Purple otters have voted to shelve the invoices." and got "X-2 is still open: the team did not say that just now. Drop it only on their own words or pick; you may suggest it."
     ![Offered, not dropped](factory/runs/issue-890-check-asked.png)
     ![Refused](factory/runs/issue-890-check-refused.png)
   - **Verdict:** Proven.

10. **Promise:** With the real Doodle, the question from X-47 ends with the exploration dropped.
   - **Did:** Got Doodle to offer "Drop it" on X-1, picked it, looked at the page.
   - **Mocked:** X-47's conversation is not in the copy.
   - **Saw:** The page went to the list; X-1 is Dropped (promises 1, 3, 4).
   - **Verdict:** Proven, on X-1 in X-47's place.

11. **Promise:** The test that failed on main passes, with the card's tests.
   - **Did:** Ran `npm run test:file` on `expert.test.ts`, `doodle-drop.test.ts` and `talk-steps.test.ts`. A test, not a screen: nothing of it is seen in the page.
   - **Saw:** 28 pass, 0 fail, among them "handing off starts no Expert look". The full checks are the factory's, run next; this check did not run them.
   - **Verdict:** Proven: the failed test passes here.

### Journeys

1. **Decide against an idea with a button.** X-1: asked, got choices, the drop
   failed once (locked folder), started B again, picked "Yes, drop it", looked
   at the list and reopened it. No console errors.
2. **The Drop button, for comparison.** X-6 (the Board gallery).
3. **A prototype first, then the whole idea.** X-3: built, taken off the
   board, dropped in own words.
4. **The guard.** X-2, as promise 9.
5. **German and Italian.** X-3 shows "Hat die Exploration verworfen" and "Ha
   lasciato l'esplorazione".
   ![German](factory/runs/issue-890-check-step-de.png)
   ![Italian](factory/runs/issue-890-check-step-it.png)

Made in the demo project: X-1, X-3 and X-6 are now dropped, X-2 is open with a
longer conversation.

### Later

- A drop that fails has already stopped the prototypes; you start them again
  with Start.
- A dropped exploration still shows "Change" on an answered question.
