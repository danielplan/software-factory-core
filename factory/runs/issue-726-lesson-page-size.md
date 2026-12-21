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

## Result

The record-learnings guide now says where a lesson goes when its page is full,
and has the step run the size check on the staged pages before it finishes.

### Proof

It works as intended: all 5 promises proven.

The card has no screen. Each promise was tried with real commands, and the step
itself by a real AI that did not know what was being tested: two fresh agents,
each in a throwaway project with a real commit hook (size check and docs check),
told only to follow the guide for a run that taught one lesson about money.
The demo's own builder was not used: it starts from the demo's `origin/main`,
and the push needed to prepare that is not allowed in this session.

1. **Promise:** A lesson whose natural page is already over 1,200 words lands on a new, listed page, and the commit passes on the first try.
   - **Did:** Ran the step where the Orders lessons page had 1,251 words, then read the hook's log and the commit.
   - **Mocked:** a throwaway project (made-up lessons, run file and commit hook) in place of a company's.
   - **Saw:** One commit attempt, "exit 0". The lesson is on the new page `orders-money.md`, listed as "Money in the Orders service: adding up amounts." The full page is unchanged. The agent said: "It has its own topic page because `orders-service.md` already has 1,251 words, over the 1,200 limit."
   - **Verdict:** Proven: new listed page, first commit passed.
2. **Promise:** The same happens when the lesson would push a page over 1,200 words.
   - **Did:** A second fresh run, with the page at 1,185 words.
   - **Mocked:** a throwaway project, as above.
   - **Saw:** One commit attempt, "exit 0"; a new listed page; the old page still 1,185 words and not split. The agent said: "the lesson would have pushed it past 1,200."
   - **Verdict:** Proven: new listed page, no split, first commit passed.
3. **Promise:** Before finishing, the step runs the size check on the pages it changed, staged first.
   - **Did:** Read both runs' commands. Added a lesson to the full page by hand and ran the check unstaged, then staged.
   - **Saw:** Both runs ran `git add` on their pages, then `check-size` on them (exit 0), then committed. By hand: unstaged "exit 0"; staged "1268 words, over 1200, and longer than before (1251)", "exit 1".
   - **Verdict:** Proven: both runs did it, and staging first matters.
4. **Promise:** The limit and the commit check stay the same.
   - **Did:** Read the branch's changes against main.
   - **Saw:** Only the guide and this run file changed; the hand-made lesson in 3 is still refused at 1,200.
   - **Verdict:** Proven: no code or hook changed.
5. **Promise:** Companies get the new guide with their next upgrade.
   - **Did:** Put main's guide in a throwaway project, then ran the skill installer the upgrade calls.
   - **Mocked:** only the installer was run, not a whole upgrade with a release.
   - **Saw:** The size step was missing before and present after.
   - **Verdict:** Proven: the old guide is replaced.

### Journeys

1. **The builder records a lesson for a full page.** Proofs 1 and 3. Nothing on screen changes, so no browser journey or screenshot.
2. **The builder records a lesson for a nearly full page.** Proof 2.

### Fixed while checking

- Step 6 of the guide now sends the lesson to a new page only when the page is
  refused for its words; a line that is too long is broken where it is. The two
  runs above were made before this wording change.

### Later

- The full page itself stays over the limit, as planned: the next change that
  adds to it has to split it.

### Try it

- **Open:** /

### Next step

- **Answer:** Ready to merge
- **Say:** A real AI recorded a lesson for a full page and for a nearly full one. Both times it made a new page and the commit passed on the first try.
