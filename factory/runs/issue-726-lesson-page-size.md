# Card #726: A full lessons page is only found at the commit, not during record-learnings

Card: https://github.com/danielplan/software-factory-core/issues/726

## Plan and checks

The agreed plan (on the card): the record-learnings step runs the size check on
the pages it changed, staged first, and a full page's lesson goes on a new topic
page listed in the lessons index, without splitting the old page first. The
limit and the commit check stay the same.

Checks:

1. In a throwaway project with a lessons page over 1,200 words: a lesson added
   to it is refused once staged (and passes unstaged, hence "stage first"); the
   same lesson on a new, listed page passes.
2. The skill's own tests and the format check. It is an instruction change, so
   no new test.

## Reach

- `packages/skills/skills/record-learnings/SKILL.md`, the only guide of the
  step. Factories get it with their next upgrade; this repository's own copies
  (`.claude/`, `.agents/`) are written by its upgrade.
- The size check's refusal message still says to split the page
  (`packages/server/src/size-check.ts`). The guide says what to do instead for
  a lessons page.

## Done

The guide has the full-page rule (step 2) and a size check before finishing and
committing (step 6). Check 1 behaved as described.

## Refactor review

Reviewed the three added lines against the step's callers (`flow-steps.ts`, the
extra knowledge round in `builder/prompts.ts`): both send the agent to the same
guide, so the rule lives in one place. No change. Step 6 points back to step 2
rather than being a second rule. The size check's message is left as it is (the
plan keeps the commit check unchanged).
