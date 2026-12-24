# A moment without GitHub in the checks step never pauses the card

Card: https://github.com/danielplan/software-factory-core/issues/849

## The agreed plan

- In the checks step, Kobble asks again a few times, with growing waits, when
  GitHub does not answer: bringing main in, checking the card, pushing.
- Only if GitHub stays silent the card pauses and carries on by itself, as
  before.
- Checks, time limits and real refusals stay as they are.

## Reach

`BuildLine.checks` in `builder/build-line.ts`; `publishBranch` in
`builder/branches.ts` (only the checks step calls it); `codeHostCall` in
`builder/code-host-calls.ts` (also the take and pull request calls, unchanged).

## Plan and checks

1. `packages/server/test/checks-github-silent.test.ts`: one missed answer
   (main branch, claim, push) goes on; silent for good pauses and carries on
   after ten minutes.
2. The calls in the checks step tried again, with no new time limit.
3. `docs/reference/features/github-hiccups.md`.

## Notes

- Merging main in the checks step is local (no download). What asks GitHub
  there is the main branch's name (also inside `at.build()`, through
  `copyMaker`), the claim (`ls-remote`) and the push.
- Only the push is tried again, never `publishBranch`: a second commit pass
  would see the tree unchanged and skip the hooks on work they had changed.
- The restart by hand the card reports was not reproduced: in the test a
  paused card carries on by itself.

## Refactor review

Reviewed the diff against the card and the callers of `publishBranch` and
`codeHostCall`. The retry reuses the build line's own `codeHostCall`, and
`directly` stays the default, as in `claim.ts` and `take-guards.ts`. Only two
comment blocks were reflowed; nothing else to change.

## Result

Built: in the checks step, Kobble asks GitHub again (after 5, 15 and 45
seconds) when it gets no answer. Only a GitHub that stays silent pauses the
card, which carries on by itself.

How to try it: it shows only when GitHub misses an answer while a card is at
"Run the checks"; the card then goes on to Review without a pause.

### Proof

Not proven: promise 3.

1. **Promise:** GitHub misses one answer when Kobble checks it still has the card: the card goes on without a pause.
   - **Did:** Made demo card #912 in this copy, switched the builder on, and let the fake GitHub miss that one question during "Run the checks".
   - **Mocked:** GitHub is the demo's local folder; a script in front of it answered "Connection timed out" once.
   - **Saw:** The fake GitHub logged "card check: missed" at 14:23:35, and the next try went through. The card reached Review as "Ready to merge", with "Started building" and "Checks passed" in its history and no pause.
     ![#912 in Review](factory/runs/issue-849-check-went-on.png)
     ![#912 history](factory/runs/issue-849-check-activity.png)
   - **Verdict:** Proven: one missed answer did not pause the card.

2. **Promise:** GitHub misses one answer when the work is sent: the card goes on without a pause.
   - **Did:** Same run of #912: the first push was answered with an error.
   - **Mocked:** a hook in the demo's local repository answered "Internal Server Error" once.
   - **Saw:** "push: missed once" at 14:23:40, "push: accepted" at 14:23:45. The checks ran once. The history shows no pause.
     ![#912 history](factory/runs/issue-849-check-activity.png)
   - **Verdict:** Proven: the push was tried again five seconds later and the card went on.

3. **Promise:** GitHub misses one answer while main is brought in: the card goes on without a pause.
   - **Did:** Looked for a way to make it happen in this copy. Ran `checks-github-silent.test.ts` (4 of 4 pass), which includes this case.
   - **Saw:** Nothing on screen. At this step Kobble asks GitHub only for the main branch's name, and this copy's board reads it from a folder on this computer, which cannot miss an answer.
   - **Verdict:** Not proven: seen only in the automated test, not in the running product.
   - **Look at:** A card on a GitHub project at "Run the checks" while the connection is poor.
   - **Try it:** After merging, look at the history of the next GitHub cards that pass "Run the checks".
   - **Should see:** "Checks passed", with no pause right before it for a single missed answer.

4. **Promise:** GitHub stays silent: the card pauses, and after ten minutes carries on by itself.
   - **Did:** Made #913 and left the fake GitHub refusing every push until the card paused, then brought it back and did not touch the card.
   - **Mocked:** the same hook, answering "Internal Server Error" to every push.
   - **Saw:** Four tries (14:37:15, 14:37:20, 14:37:35, 14:38:20), then "Paused: GitHub didn't answer in time. It carries on by itself at about 02:48 PM". At 14:50 it ran the checks again by itself and reached Review.
     ![#913 paused](factory/runs/issue-849-check-paused.png)
     ![#913 history](factory/runs/issue-849-check-history.png)
   - **Verdict:** Proven: paused only after all tries, and resumed with nobody doing anything.

5. **Promise:** The checks and real refusals stay as they are: a real refusal is not taken for GitHub being silent.
   - **Did:** When #913 resumed, the fake GitHub refused its push twice for a real reason ("pushes to this branch are not allowed").
   - **Mocked:** the same hook, with a refusal in place of an error page.
   - **Saw:** Both refusals at 14:50:23, no second pause: the work went back to be looked at, was checked again, and the push was accepted at 14:50:47. In #912 the checks ran once.
     ![#913 history](factory/runs/issue-849-check-history.png)
   - **Verdict:** Proven: the refusal got no waiting tries and no pause.

6. **Promise:** Time limits stay as they are: a push that takes longer than a minute is not cut off.
   - **Did:** Made #914 and held its push for 90 seconds.
   - **Mocked:** a hook that waits 90 seconds and then accepts.
   - **Saw:** Push started 14:54:39, accepted 14:56:09. The card reached Review with no pause and no second push.
     ![#914 history](factory/runs/issue-849-check-slow-push.png)
   - **Verdict:** Proven: the slow push went through on its first try.

### Journeys

1. **A card is built while GitHub misses an answer** (#912): To do, builder
   on, "Run the checks", Review. No pause. Merged in the demo project. The
   browser console showed no errors or warnings up to #913.
2. **GitHub stays silent, then comes back** (#913): paused, carried on by
   itself, one real refusal handled, Review.
3. **A slow push** (#914): Review, no pause.

The builder was switched off again and the fake GitHub removed. The demo
project keeps cards #912 (merged), #913 and #914 (in Review).

### Feature check limited

Needs a real GitHub: one of the three calls cannot miss an answer in this copy.

- Asking for the main branch's name during the checks: watch the history of
  the next GitHub cards at "Run the checks".

### Later

- GitHub was only simulated; no real outage was tried.
- Why the card in the report needed a restart by hand is still unknown. Here
  the paused card carried on by itself.
- When checks fail and main fails too, the questions to the board about it
  (`builder/main-fails.ts`) are still asked once. Not part of this card.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** A missed answer when saving the work, a long silence and a real refusal were all seen working. One case, asking for the main branch's name, could not be tried here; if it fails, the card pauses and carries on by itself, as before.
