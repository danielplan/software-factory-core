# Card #775: the feature check waited most of an hour asleep

Card: https://github.com/danielplan/software-factory-core/issues/775

## Request

While checking a card, agents waited for slow trial and demo runs with sleeps
of several minutes, missed early results and restarted the check to keep it
alive (also signals S-0190, S-0194, S-0195).

## Plan and checks

1. Refuse `sleep` for factory agents (`core/src/agents/claude.ts`).
2. One way to wait, for building and checking: `browser_wait_for` in rounds of
   30 seconds, until success or failure shows (`factory/session.md`, pointed to
   from `check-feature`).
3. At most 10 minutes in all, then Not proven; never restart a product to keep
   the check alive.

Checks: the refused list (`core/test/agent-allowed.test.ts`), the guides'
rules (`skills/test/skills.test.ts`), Doodle's refusals
(`server/test/doodle-refusals.test.ts`).

## Reach

- Every agent's run gets the refused list, not only the build line's: Sprocket,
  the Expert, Doodle and the others.
- Doodle's refusals are filed as Kobble bugs: a refused `sleep` is now one of
  the expected ones (`explorations/refusals.ts`).
- Codex has no refused list beyond its prompt: it gets the guide's rule only.
- A `sleep` inside `sh -c` or a script is not caught; the guide rules it out.

## Refactor review

Reviewed the diff and who uses it: the refused list is built in one place
(`claudeArgs`), and the full waiting rule is in one guide, with a short
pointer in `check-feature`. No change to make.

## Result

Built as planned, and tried with the real AI: the builder of the copy's demo
project built three small cards with slow waits (#908, #909, #910), on a shop
page each. Claude's usage limit, GitHub and the other demo cards were the
usual made-up ones and were not used. Nothing was changed while checking.

**Where the Proof comes from:** the live runs below were seen earlier on
2026-12-23, and were not run again: the owner wrote on the card to keep that
check and carry on. After it, the latest main was merged in. It changes neither
the refused list nor the waiting rule. In this last round: the screenshots
were looked at again, the three test files of the card pass (28 tests), and
the Factory page opens with no console errors.

![the Factory page after main](factory/runs/issue-775-factory-after-main.png)

To try it: give the factory a card whose result takes longer than 10 minutes
to show, and open the card's Live tab during the feature check.

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** A factory agent that tries to sleep is refused.
   - **Did:** Card #908 asked the demo's builder to run `sleep 5` once.
   - **Saw:** The card said "A tool failed: Permission to use Bash with command
     sleep 5 has been denied."
     ![sleep refused](factory/runs/issue-775-sleep-refused.png)
   - **Verdict:** Proven: refused by the real run. This is for Claude; Codex
     has no list of refused commands and gets the guide's rule only.
2. **Promise:** An agent waits by watching the page in short rounds, and a round
   ends as soon as success or failure shows.
   - **Did:** Watched the demo agents on the Live tab, building and checking.
     Tried the same browser tool on a page of my own that succeeds, fails or
     stays as it is.
   - **Mocked:** the failing run was a made-up page in my browser, not an agent's
     trial run.
   - **Saw:** The agents waited with `browser_wait_for` in rounds of 30 seconds.
     On my page a round ended after 8 seconds on success, after 8 seconds when
     the "running" words went on failure, and after 31 seconds with neither.
   - **Verdict:** Proven: one way to wait, used in building and in checking.
3. **Promise:** While checking a card with slow work, the agent uses no sleeps.
   - **Did:** Read the Live tab of the three demo cards' steps.
   - **Saw:** Only browser waits while waiting. The one `sleep` was the one #908
     asked for.
     ![rounds of waiting](factory/runs/issue-775-waiting-rounds.png)
   - **Verdict:** Proven: no sleep in what the Live tabs showed.
4. **Promise:** The agent goes on as soon as the result appears.
   - **Did:** Card #909: an answer after a random time, watched by the demo's
     checker.
   - **Saw:** "The carrier answered a couple of minutes after the click"; the
     whole check step took 3 min 21 s. On #908 it went on after a 45 second
     trial.
     ![answered, goes on](factory/runs/issue-775-answered-goes-on.png)
   - **Verdict:** Proven: it did not wait out the 10 minutes.
5. **Promise:** When no result appears, the agent finishes after about 10
   minutes of waiting and marks it Not proven.
   - **Did:** Card #910: an answer that did not come, watched by the demo's
     checker. Card #909's builder was in the same spot while building.
   - **Saw:** "The 10-minute wait is used up and 'Courier answered' hasn't
     appeared, so I'll record that one as not proven." The check step took
     11 min 21 s and the card went to Review as not proven. The builder of #909
     stopped after its 20th round (12 min for the whole step).
     ![ten minutes used up](factory/runs/issue-775-ten-minutes.png)
   - **Verdict:** Proven: both stopped at 10 minutes and finished.
6. **Promise:** No product is restarted to keep the wait alive.
   - **Did:** Read the Live tab during the long waits of #909 and #910.
   - **Saw:** Waits, screenshots and the write-up; no restart.
   - **Verdict:** Proven: none in either 10 minute wait.

### Journeys

1. **A person follows a card with slow work.** Steps: in the copy's demo project,
   put a card in To do, switch the builder on, open the card's Live tab. Happened:
   all three cards went through to Review; #908 and #910 say what was not seen
   and how to try it. No console errors on the Factory page. The builder was
   switched off again, and the two cards moved out of To do were put back.

### Later

- Each 30 second round that ends with nothing shows on the card and its Live tab
  as "A tool failed: … TimeoutError", up to 20 times. It works, but reads as
  something broken.
- The limit is per step: a card can wait 10 minutes in building and 10 more in
  its check.
- When an agent can tell that a result takes longer than 10 minutes (#908, 40
  minutes), it does not wait at all and says Not proven at once.
- A `sleep` behind `timeout` or `nohup` is refused too, but Doodle's refusals
  would still file it as a Kobble bug (`explorations/refusals.ts`). Rare.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** Agents were seen waiting on screen without sleeping: they went on as
  soon as a result showed, and gave up after 10 minutes. While one waits, the
  card can say "A tool failed" after each half minute; nothing is broken then.
