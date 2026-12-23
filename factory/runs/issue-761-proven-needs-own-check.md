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
