# Card #729: A card resumed on an existing branch had no run file, and its implement step stopped

Card: https://github.com/danielplan/software-factory-core/issues/729

## Plan and checks (the agreed plan)

- A continued card is told to read the run file only when it is in its copy.
- When it is missing: check what the branch holds, open a new run file from the
  card's plan, carry on without stopping.
- Cards with a run file, and new cards, as before.
- Checks: a test for file there and file missing; in the demo, answer #48's
  question and see what its agent is told.

## Reach

- Implement is the only prompt that says to read the run file
  (`prompts.ts` `buildPrompt`): every session, also after a question, a change
  asked for and a change list from the feature check.
- The builder's guide (`skills/factory/board.md`) said the same: brought in line.
- `copy-tools.ts` already says to rebuild a missing run file (only with the
  repository tool); it agrees, left as it is.
- The agent evals call `buildPrompt`: they keep the "run file there" wording.

## Done

- `builder/run-file.ts` (`earlierWork`): looks for `issue-<card>[-name].md` in
  `factory/runs/` and `runs/`; the factory's `-feature-check.md` is not it.
- `prompts.ts`, `build-line.ts`: the prompt follows what the copy holds.
- Tests: `builder-run-file.test.ts`; `builder.test.ts` checks it through the line.
- Docs: `docs/reference/features/build-copies.md`. No migration: nothing a
  company writes changes (the skill's guide comes with the upgrade).

## Checked

Those tests, `builder-change-prompt.test.ts`, type check. Not run: the demo with
the real Claude (left to the feature check).

## Refactor review

Reviewed the diff and the other places that name run files. Made, with no change
in behaviour: the check file's name now comes from `check-file.ts`
(`checkFileName`) instead of being written twice, and the build line reads the
copy's run file in two plain lines. Tests near the change, type check and eslint
pass again.

## Later

- The card look (`card-look.ts`) lists run files only under `runs/`, so it says
  "no run file yet" for one in `factory/runs/`. It did so before this card.

- Both feature-check and `check-main` prompts may name a run file that is not
  there; neither was reported.

## Feature check

A card picked up again is told to read its run file only when its copy has it.
Tried in the demo with a real agent. The demo's builder ran on Codex, not
Claude. The demo board and its cards are made up.

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** A card picked up again with no run file is not told to read one.
   - **Did:** Switched Bolt on. Retried #48, which had stopped before writing a
     run file, and read what its resumed session was told.
   - **Saw:** "earlier work on this branch exists: continue from it. Your copy
     has no run file for this card, so do not look for one and do not stop for
     it".
   - **Verdict:** Proven: no "read the run file first".
2. **Promise:** It checks what the branch holds and opens a new run file from
   the card's plan.
   - **Did:** #49 stopped with a question; answered it on the Factory page.
   - **Saw:** Told to "check what the branch already holds" and "open a new run
     file `factory/runs/issue-49-short-name.md`". It wrote
     `issue-49-sold-out.md` with the request and plan. #48 reported "I checked
     the branch against main".
     ![#48 after it was picked up again](factory/runs/issue-729-48-resumed.png)
   - **Verdict:** Proven: the branch was checked and the file opened, with its
     own short name.
3. **Promise:** After the question is answered, the card carries on building.
   - **Did:** Waited for Bolt to pick #49 up again.
   - **Saw:** #49 went through every step to a pull request and Review.
     ![#49 in Review](factory/runs/issue-729-49-done.png)
   - **Verdict:** Proven: it did not stop for the missing file.
4. **Promise:** Cards with their run file, and new cards, work as before.
   - **Did:** #48 and #49 started as new cards. Later pressed Doesn't work on
     #49 and sent it back, its run file now on the branch.
   - **Saw:** New: "in the factory's own working copy." with nothing about
     earlier work. Sent back: "continue from it (read the run file first)". The
     file was in its copy, and the card went through to Review again.
   - **Verdict:** Proven.
5. **Promise:** A test covers both cases, file there and file missing.
   - **Did:** Ran `builder-run-file.test.ts`, `builder.test.ts` and
     `builder-change-prompt.test.ts`.
   - **Saw:** All pass (4, 11 and 3).
   - **Verdict:** Proven.

The builder's doubt (no real agent had carried on from the new wording) is
settled by promises 2 and 3. The plan names #48; its question did not come up
this time, because the session stopped for a tool the copy lacks (Gortex), so
the question and answer were walked with #49.

### Journeys

1. **A card stops before writing a run file and is retried (#48).** Factory
   page, Bolt on, Retry. Told to open a run file; stopped again for Gortex.
2. **A card asks, is answered and is picked up (#49).** Answered in the Stuck
   card; it carried on to Review. No console errors on the last check.
   ![The board before](factory/runs/issue-729-board.png)
3. **A card sent back with its run file (#49).** Told to read it; Review again.

Bolt is switched off again. In the demo project #48 stays stuck on Gortex and
#49 is in Review with a one-line README change.

### Next step

- **Answer:** Ready to merge
- **Say:** A card picked up again without its notes now starts a new set and
  carries on, and one that has them reads them as before. Both were seen
  working.

### Try it

- **Open:** /factory
