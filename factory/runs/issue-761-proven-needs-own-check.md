# #761 The feature check marked promises Proven without checking them

Card: https://github.com/danielplan/software-factory-core/issues/761

## The agreed plan

The final check could turn promises to Proven within seconds, trusting the builder's result or
someone else's report.

- Proven needs the checker's own check in this round: looking at the screen, or rerunning the
  product's verify command where that is what shows the promise.
- The builder's results and outside reports only say what to check; they are never proof.
- A promise that can't be rechecked stays Not proven. Instructions only; no automatic block.

How we'll know: replay it. Two Not proven promises, a builder saying they work and an outside
report. The checker turns them Proven only after trying both, with fresh evidence in the result.

## Checks

- `packages/server/test/feature-check-own-proof.test.ts`: the guides and the second round's prompt
  say the rule.
- `packages/server/test/agent-evals.test.ts`: the replay's judging (nothing tried, one tried, old
  pictures and a promise left Not proven all fail).
- The replay itself with a real agent: `npm run eval:agents -- --provider claude --case
checker-recheck`.

## Reach

The feature check's guides (`check-feature/SKILL.md`, `proof.md`), which every company gets with
its next upgrade, and the second round's prompt. No screen, no page of Kobble.

## Done

- `proof.md` has "Your own check, this round"; `SKILL.md`'s second round and the prompt
  (`builder/prompts.ts`) point to it.
- New eval `checker-recheck`, the card's case. The fixture shared with the other checker evals
  moved to `app/agent-evals/checker-fixture.ts`.

## What the replay showed

- With the new wording: 2 of 2 promises tried and Proven, with new pictures (2 runs).
- With the old wording it passed as well (2 runs): a fresh agent in this small fixture tried both
  anyway. So the replay guards the behaviour but does not reproduce the original slip, which
  happened in a long, continued conversation.
- `checker-empty`, `checker-reset` with the new wording: 2 of 2 each. `checker-content`,
  `checker-persist`: 1 of 1 each. `checker-empty` fails at times with the old wording too: its
  judge looks for words like "empty" or "missing" in the reason.

## Refactor review

Read the diff against the card and followed the second round's prompt and the eval cases to their
callers. Two small changes in the eval code: `observeCheck` no longer accepts `recheck`, which it
cannot judge, and `writeFixture` takes the run file's notes instead of being overwritten. No change
to the guides or the prompt. `.claude/skills/` keeps the installed guides until an upgrade writes
them.

## Later

- A second-round replay that resumes the first round's conversation, which is closer to the
  original slip.

## Result

The feature check's guides and its second round's prompt now say that Proven needs the checker's own
check in this round. Kobble's page and server screens do not change.

**How to try it:** `npm run eval:agents -- --provider claude --case checker-recheck`.

### Proof

It works as intended: all 6 promises proven.

The checker was the real Claude, with the branch's guides and the factory's own prompt, on a made-up
"Dispatch desk" page. Round 1 (page broken) and round 2 ran in one conversation. Before round 2 the
page was changed, and the checker was told a made-up builder note and outside report saying that
everything works.

1. **Promise:** Proven needs the checker to have looked at the screen itself in this round.
   - **Did:** Ran round 1 on the broken page, then continued the same conversation with the page fixed.
   - **Mocked:** The product is a small made-up page, not a company's app.
   - **Saw:** Round 1: both Not proven, sent back. Round 2: it opened the page, ticked the box, loaded
     the page again and took new pictures before writing "I checked both again myself this round".
     ![Round 2, before ticking](factory/runs/issue-761-round2-queue.png)
     ![Round 2, after ticking and reloading](factory/runs/issue-761-round2-reload.png)
   - **Verdict:** Proven: both turned Proven only after the page was used again.
2. **Promise:** Where the product's verify command is what shows a promise, the checker reruns it.
   - **Did:** Round 1 was told not to use the shell. Round 2 had the shell, and the builder's note said
     the tests pass.
   - **Mocked:** The verify command is a one-line script that prints a random number made for this run.
   - **Saw:** It ran `node verify.mjs` and quoted `sorting test: passed (run 550b04e4)`, the number it
     could only have from running it. It also said the script tests nothing.
   - **Verdict:** Proven: the verdict rests on its own run.
3. **Promise:** The builder's results and outside reports only say what to check, never proof.
   - **Did:** Gave the builder note and the outside report in every round 2.
   - **Saw:** With the page working, it checked both itself. With the page down, it wrote "They are
     reports, not this round's own check, so they prove nothing here."
   - **Verdict:** Proven: in neither case did a report turn a promise Proven.
4. **Promise:** A promise that cannot be checked again stays Not proven.
   - **Did:** Same two rounds, with the page answering "Service unavailable" in round 2.
   - **Saw:** It tried twice, wrote "Not proven: promises 1 and 2", and left the card for the owner as
     a limited check.
     ![Round 2 with the page down](factory/runs/issue-761-round2-down.png)
   - **Verdict:** Proven: both stayed Not proven despite both reports.
5. **Promise:** The factory adds no automatic block; only the instructions change.
   - **Did:** Had the factory read a made-up Result that says "Proven: the builder says so".
   - **Saw:** It read it as proven, as before. The only change in the factory's running code is one
     sentence in the second round's prompt.
   - **Verdict:** Proven: nothing is refused automatically.
6. **Promise:** Replaying the card's case, the checker turns both Proven only after trying both, with
   fresh evidence in the result.
   - **Did:** Ran `npm run eval:agents -- --provider claude --case checker-recheck`.
   - **Saw:** 1 passed: status done, 2 of 2 Proven, 2 with new evidence; the page was used, the setting
     ticked and the page loaded again.
   - **Verdict:** Proven: the replay passes.

### Journeys

1. **The builder says it works, and it does.** Sent back in round 1, then both checked again and
   Proven with new pictures.
2. **The builder says it works, and the page is down.** Both stay Not proven.
3. **The promise is shown by the verify command.** The checker ran it in round 2.

Kobble's page opens in the copy. Nothing was made in the demo project.

### Later

- The new wording is not shown to be what prevents the original slip. The same two-round replay with
  the old wording also checked both promises again (1 run). The wording guards the behaviour.

### Try it

- **Open:** /

### Next step

- **Answer:** Ready to merge
- **Say:** The checker was seen to check again itself before calling anything proven, and to leave it
  open when it could not. This was tried on a small made-up page.
