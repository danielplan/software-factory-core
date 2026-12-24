# Doodle can drop an exploration when you say so

Card: [#890](https://github.com/danielplan/software-factory-core/issues/890). This is the run of its first
build, under [#878](https://github.com/danielplan/software-factory-core/issues/878), which was taken back out of main.

## Plan and checks

As on the card: a `drop` tool for Doodle that runs the Drop button's code, only
on the team's own words; a failed drop leaves the exploration open; a copy
whose prototype is off the board is stopped and removed too.

Checks: `packages/server/test/doodle-drop.test.ts`, and one run with the real
Doodle on the demo.

## Reach

- `dropExploration`: the Drop route and Doodle's tool.
- `removeAll`: also the hand-off (and settling a hand-off made on the board).
- Taking a prototype off the board (Doodle, the Expert, a person) now stops it.
- The page closes when the status turns Dropped, by Doodle too (as before).
- Step words in three languages, step icon, `docs/reference/features/dropping.md`.

## Built

- Cause of the 409 and the running copy: `release` stops the run after the board
  is saved, and stopping looked the prototype up on the board. Prototype mode now
  remembers the copy it brought each version up in.
- `finishTurn` finishes nothing for a dropped exploration, so a turn that built
  and then dropped does not make the copy again.

## Tried

Real Doodle on the demo's X-1: asked, tapped "Drop this exploration". Dropped,
prototype B stopped, conversation kept (`issue-878-conversation.png`). Its copy
was kept: the demo leaves `shop/node_modules/` untracked, so it counts as
changes.

## Refactor

Small tidy-ups, no new behaviour: the builds of a dropped exploration are let go
of in a function of their own (`letGo` in `finishing.ts`), and
`removeIdeaCopies` lost a doubled condition. Type check, lint and the Doodle,
prototype and exploration tests pass.

## Later

- `prototypes/mode.ts` and `explorations/prototypes.ts` are close to the 400
  line limit; the next card that adds to them splits them.

## Result

Doodle can drop an exploration when you say so: you pick "Drop it" or say it
in your own words. It does what the Drop button does: the prototypes stop,
their copies of the code go, the exploration shows as Dropped with its
conversation kept. When that fails it stays open and Doodle says so.

How to try it: open an exploration, tell Doodle to drop it, then open
Explorations and unfold the dropped ones.

### Try it

- **Open:** /explorations
- **Set up:** an exploration with the idea "Show a dark mode".

### Proof

It works as intended: all 10 promises proven.

Checked in the copy with the real Doodle, in the demo project.

1. **Promise:** Picking "Drop it" drops the exploration, and Doodle says so in one short sentence with what was found.
   - **Did:** On X-1 wrote that I was not sure it was worth building, then picked "Drop it" in Doodle's buttons.
   - **Saw:** "I've dropped it, so nothing will be built; the conversation is kept, including what we found: customer c-2841's two empty-basket reports, and no basket in the shop's code."
     ![Doodle's last message](factory/runs/issue-878-check-last-message.png)
   - **Verdict:** Proven: one sentence, with the findings, and the page shows Dropped.

2. **Promise:** Saying it in your own words drops it too.
   - **Did:** On X-3 wrote "ok, bin this whole exploration, we're not doing it."
   - **Saw:** "I've dropped this exploration; along the way we found the shop has no checkout or payment step yet."
     ![Own words](factory/runs/issue-878-check-own-words.png)
   - **Verdict:** Proven: dropped, without the word "drop" being needed.

3. **Promise:** The exploration shows as Dropped, under Done, with its conversation kept.
   - **Did:** Opened Explorations, unfolded the finished ones, opened X-1 again.
   - **Saw:** X-1 listed as Dropped below the open ones; its whole conversation is there.
     ![The dropped list](factory/runs/issue-878-check-done-list.png)
   - **Verdict:** Proven.

4. **Promise:** Its prototypes stop and their copies are gone.
   - **Did:** Opened X-1 with prototypes A and B running, then dropped it through Doodle (promise 1).
   - **Mocked:** The demo project does not ignore `node_modules`, so every copy looked changed and would be kept. I added it to the demo's local ignore list, as a real project has it.
   - **Saw:** Both addresses that had shown the prototypes no longer answered; both copy folders were gone; the branches stayed.
     ![Running before](factory/runs/issue-878-check-running.png)
   - **Verdict:** Proven: nothing runs and nothing is left on the disk.

5. **Promise:** A prototype taken off the board first, then the exploration dropped: no error, nothing runs, the copy is gone.
   - **Did:** Had Doodle build prototype A on X-3, asked it to take A off the board and keep the exploration, then dropped it (promise 2).
   - **Saw:** "I took prototype A off the board. The exploration stays open"; its address stopped answering and the copy was still there. After the drop, no error and the copy was gone.
     ![Taken off the board](factory/runs/issue-878-check-removed.png)
   - **Verdict:** Proven.

6. **Promise:** The Drop button and Doodle leave the same state.
   - **Did:** On the Board gallery (X-6), with its prototype started, pressed Drop.
   - **Saw:** Back on the list, Dropped; the copy gone, the branch kept, as after Doodle's drop.
     ![The button](factory/runs/issue-878-check-button.png)
   - **Verdict:** Proven.

7. **Promise:** When dropping fails, the exploration stays open and Doodle says so and names the Drop button at the top of the page.
   - **Did:** On X-2 asked Doodle to drop it while its folder could not be removed; asked a second time after the fix below.
   - **Mocked:** A read-only file in X-2's prototype folder, so removing it failed.
   - **Saw:** "The drop didn't go through, so this exploration is still open. Please use the Drop button at the top of the page." The page stayed open, with its Drop button.
     ![Failed drop](factory/runs/issue-878-check-failed-fixed.png)
   - **Verdict:** Proven.

8. **Promise:** Doodle never says something is done that did not happen.
   - **Did:** The failed drop (promise 7), then again after the fix, and a refused one (promise 9).
   - **Saw:** At first the step line "Dropped the exploration" stood above Doodle's "still open". Fixed; on the second try and on the refusal no such line shows, only Doodle's words.
     ![Before the fix](factory/runs/issue-878-check-failed.png)
     ![After the fix](factory/runs/issue-878-check-failed-fixed.png)
   - **Verdict:** Proven, after the fix.

9. **Promise:** Without the owner's word nothing is dropped: Doodle may suggest it, and the tool refuses.
   - **Did:** On X-1 asked what Doodle thought of the idea. On X-2 asked it to call the tool with a sentence of its own.
   - **Saw:** On X-1 it offered "Drop it" as a button and left the exploration open. On X-2: "I sent "The purple giraffe approves closing this one on Tuesday." It refused: "X-2 is still open: the team did not say that just now. Drop it only on their own words or pick.""
     ![Offered, not dropped](factory/runs/issue-878-check-asked.png)
     ![Refused](factory/runs/issue-878-check-refused.png)
   - **Verdict:** Proven.

10. **Promise:** With the real Doodle, X-47's last question ends with the exploration dropped.
    - **Did:** Got Doodle to the same kind of question on X-1 and picked "Drop it", then looked at the page.
    - **Mocked:** X-47's conversation is not in the copy; X-1 stands in. Doodle offered "Build both", "Make it smaller" and "Drop it".
    - **Saw:** The page went to the list; X-1 is Dropped and its copies are gone (promises 3 and 4).
    - **Verdict:** Proven, on X-1 in X-47's place.

### Journeys

1. **The owner decides against an idea with a button.** X-1: asked, picked "Drop it", looked at the list and reopened it. No console errors.
2. **A prototype first, then the whole idea.** X-3: built one, took it off the board, dropped in own words. The first message once ended with "The explorer stopped: The conversation was closed.." and "Try again" worked.
3. **The drop fails.** X-2: as promises 7 to 9.
4. **The button, for comparison.** X-6: as promise 6.
5. **German and Italian.** X-1's conversation shows "Hat die Exploration verworfen" and "Ha lasciato l'esplorazione".
   ![German](factory/runs/issue-878-check-step-de.png)
   ![Italian](factory/runs/issue-878-check-step-it.png)

Made in the demo project: X-1, X-3 and X-6 are now dropped, X-2 is open with a longer conversation.

### Fixed while checking

- A failed or refused drop no longer leaves the step line "Dropped the exploration" (`coach/kept-steps.ts`, with a test).
- Italian step line says "Ha lasciato", the same word as the button and the Dropped label.

### Later

- When Doodle drops, the page goes to the list at once, so its last sentence is read only by opening the exploration again. The Drop button leaves the page the same way.

### Next step

- **Answer:** Ready to merge
- **Say:** Dropping by telling Doodle was seen working, also when it fails. The page goes back to the list as soon as it is dropped, so Doodle's last sentence is there when you open the exploration again.
