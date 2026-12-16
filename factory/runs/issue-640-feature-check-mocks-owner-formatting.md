# The feature check may mock, listens to the owner, and never stops on formatting

Card [#640](https://github.com/danielplan/software-factory-core/issues/640).

## Plan

(The card's agreed plan.)

1. **Mocks** where the real thing is hard to set up (a made-up release, a local git remote, an answer changed in the browser, a clock); named in the proof block; what the card changes is never mocked; a promise so shown is Proven with the mock beside it.
2. **The owner's word counts**: "no proof needed" (all or some) takes the card to Review with those promises not proven ("the owner said no proof is needed"); Merge asks first.
3. **A formatting slip never reaches the owner**: a numbered Proof with Verdicts is read; what is still unreadable goes back to the checker once, in its conversation; only no proof at all stops the card, naming what is missing.

## Reach

- Server: `builder/not-proven.ts` (`blocksOf`, `proofProblemOf`, `waivedOf`, the `Mocked` line, `provenOrStop`), `builder/check-ends.ts` (`provenOr` sends the format turn), `builder/prompts.ts` (`proofFormatPrompt`, the owner sentence in the check's prompt), `builder/build-line.ts` (passes the checker's conversation).
- The Review page already shows each promise's `why`, so a mock rides on it (no dashboard change); the proof mark's shape is unchanged.
- Skills: `check-feature` (`proof.md`, new `mocks.md` and `owner.md`, `SKILL.md`, `decide.md`, `limited.md`, `journeys.md`), copies in `.claude/skills` and `.agents/skills`.
- Docs: `feature-check-proof.md`, `feature-check.md`, the lesson `prove-every-promise.md`.

## Decisions

- The owner's word is judged by the checker (an agent), who writes a section `### Proof waived by the owner`; the factory reads that heading like `### Feature check limited`, not words in the comment. It excuses the stop, and Review lists the promises (their Not proven verdicts, or one line for the card when none).
- The mock rides on `why` ("... Mocked: ...") instead of a new field on the proof mark: no schema change, and Review shows it as it is.
- Only an unreadable Proof is sent back (once); a Result with no `### Proof` or nothing under it is not, since there is nothing to fix.
- No migration: skills are replaced whole at every upgrade and nothing a company writes changes.

## Checks

- #636's Result as first written (cd7aa3ba) read: six promises, three proven, three not (tried by hand against the commit's file).
- `test/proof-formats.test.ts` (readings, problems, waiver, mock), `test/proof-hand-over.test.ts` (the whole line: back once, still unreadable, no proof, waiver reaches Review, nothing merges).

## Not seen

The skill text (what the checker does with a mock, how it judges the owner's word) is an agent's judgement and cannot be tested here; the next feature checks show it.

## Refactor

Reviewed the diff against its callers: `provenOr` (check-ends.ts) and `provenOrStop`/`proofFor`/`proofProblemOf`/`waivedOf` (not-proven.ts), the build line's one call site, the prompt, and the skill split (`proof.md` back under its page limit, `mocks.md` and `owner.md` apart). Nothing needed changing: the proof reading stays in one file (320 lines, under 400), each rule has one place, and the format turn reuses the checker's own conversation and the existing `agent` tool. The format turn's answer is ignored on purpose: what counts is whether the Proof reads afterwards, and `provenOrStop` stops the card with the reason when it does not.

## Later

- `not-proven.ts` now holds the proof reading, the waiver and the thread reading; split the proof parsing out if a third format ever needs it (as noted in #623).

## Result

Checked by a checker that did not build it, in the running page and by running the factory's own proof-reading code on Results written for each case (the change has no screen of its own: it changes what the check does and how the factory reads its Result).

### What was built

The feature check may make stand-ins for what surrounds a change (`mocks.md`), listens to the owner's word on a proof (`owner.md`, `### Proof waived by the owner`), and a Proof written as a numbered list without the "Promise:" label is read; a Proof that still cannot be read goes back to the checker once, in its conversation, before the card stops. The skills are changed in `packages/skills` and their two installed copies (identical).

### How to try it

Write a Result into a run file with each of the shapes below and run `provenOrStop`, `proofFor` and `notProvenFor` (`packages/server/src/extensions/factory/builder/not-proven.ts`) on it, or run `packages/server/test/proof-formats.test.ts` and `proof-hand-over.test.ts`.

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** The Result of #636 as first written (commit cd7aa3ba, no "Promise:" label) is read as six promises: three proven, three not.
   - **Did:** Took that run file from the commit and ran the factory's `proofFor` and `provenOrStop` on it.
   - **Mocked:** Only the surroundings: a made-up copy folder holding that one run file instead of the owner's copy. The reading itself is the card's real code.
   - **Saw:** Six promises: 1, 2 and 3 "not-proven" (with their reasons), 4, 5 and 6 "proven" (5 with four screenshots, 6 with two); no problem found; `provenOrStop` stops the card naming the three. The Review page, which shows exactly such a list, is the picture below.
     ![Review page of a card with promises proven and not proven](factory/runs/issue-640-review-900.png)
   - **Verdict:** Proven: three proven and three not, as the card says.
2. **Promise:** A Proof the factory cannot read goes back to the checker once; a Result without any proof stops with a message that names it.
   - **Did:** Wrote one Result with a bullet list and no verdicts under `### Proof`, and one with no Proof at all; ran `proofProblemOf` and `provenOrStop`. Ran `proof-hand-over.test.ts`, which runs the whole line with the checker's conversation.
   - **Mocked:** The checker's answer in that test is a stand-in agent; the check's own made-up run files stand for a copy.
   - **Saw:** The first is "unreadable", with what is wrong ("no numbered item with a verdict line …"); the second is "none" and stops with "its Result has no Proof (a Proof section with a block for each promise …)". The test: back once and fixed, the card goes on; still unreadable, it stops saying what is wrong; no Proof, nothing is sent back. 14 of 14 tests pass.
   - **Verdict:** Proven: unreadable goes back once, no proof stops and names what is missing.
3. **Promise:** The owner writes that no proof is needed: the card reaches Review with the yellow mark, and nothing merges by itself.
   - **Did:** Wrote a Result with `### Proof waived by the owner` for one promise, and one for all promises with no Proof; ran `provenOrStop` and `notProvenFor`. Ran the test "promises the owner said need no proof reach Review as not proven, and nothing merges".
   - **Saw:** Both go on (`provenOrStop` gives nothing to stop on). The yellow lines are "Two: the owner said no proof is needed." and, for all, "The owner said no proof is needed: …". The test shows the card in Review with its marks and no merge.
   - **Verdict:** Proven: the card goes on to Review with the owner's word as the yellow line.
4. **Promise:** An unrelated comment doesn't skip the proof.
   - **Did:** Took the Result of promise 3 without the heading (a checker that read the owner's comment as being about something else) and ran `provenOrStop`.
   - **Saw:** The card stops: "Two: the owner said no proof is needed." is listed as not proven. The factory reads only the heading the checker writes, never the words of the comment, so a comment alone changes nothing.
   - **Verdict:** Proven: without the heading the proof is still required. (Whether the checker writes it is its own judgement, told in `owner.md` and in its prompt.)
5. **Promise:** A promise proven with a mock shows the mock's name in Review.
   - **Did:** Wrote a Result with a `- **Mocked:**` line under a Proven promise ("a made-up release 9.9.9 in a local git remote …"); ran `proofFor`. Opened Review in the page and looked at how a promise's reason is shown.
   - **Mocked:** The check's own made-up run file.
   - **Saw:** The promise is "proven" and its reason ends "Mocked: A made-up release 9.9.9 in a local git remote; the real one is published on the owner's hub." In Review (card #900 of the demo board) each promise shows its reason in small text under it, which is where this line lands.
     ![Review page showing each promise's reason under it](factory/runs/issue-640-review-900.png)
   - **Verdict:** Proven: the mock's name is in the reason Review shows. The demo's card has no mock of its own, so the line was seen through the reader, not on the page.
6. **Promise:** The skills say the check may mock what surrounds a change, never what the card changes, and keep that real keys and accounts are never looked for.
   - **Did:** Read `mocks.md`, `proof.md` step 2, `journeys.md` "Stand-ins", `limited.md` and `decide.md` in `packages/skills` and in both installed copies (`diff -r`); used the mock as written for promises 1 to 5 myself.
   - **Saw:** The three copies are identical; the old wording (only declared stand-ins count, nothing may be started) is gone; the rules are there (what the card changes is never mocked, "Real keys and real accounts are never looked for", "Whatever you start for a mock, you stop").
   - **Verdict:** Proven: the text says it and a check could follow it.

### Journeys

1. **A person wants the check of a card like #636 to be read as it was written.** Steps: the run file of commit cd7aa3ba read by the real code. Happened: six promises, three and three; no console or network involved. No screenshot of its own (see promise 1).
2. **A person wants a slip in the Proof not to reach the owner.** Steps: the unreadable and the missing-Proof Results above, and the hand-over test. Happened: as promise 2.
3. **A person wants to tell the factory a proof is not needed.** Steps: the waiver Results above. Happened: card goes on to Review, yellow line, no merge; an unrelated comment (no heading) changes nothing.
4. **In reach, not in the card: the Factory page and a card in Review.** Steps: opened Factory from the sidebar, then card #900 in Review. Happened: the board, the "Not proven" mark and the promise list show as before; the diff changes no page, and the proof mark's shape is unchanged. Console: the same two hydration errors on every page ("`<button>` cannot be a descendant of `<button>`", in the sidebar's Sprocket control), not from this change. Not compared with main side by side: the diff touches no dashboard file.
   ![The Factory board](factory/runs/issue-640-factory-board.png)

### Not tried

- A real feature check run by an agent with a real owner comment: how the checker judges an owner's words is an agent's judgement and shows only in the next real check (the builder said the same).
- The mock line on the Review page itself: the demo board's cards carry fixed marks, so it was read through the factory's reader, not seen on the page.

### Later

- The factory's reader takes the first line of a promise's block that contains the verdict label as the verdict line, wherever it stands: a "Saw" line that quotes the label (as this Result's promise 2 first did) made a proven promise read as not proven. Reading only a bullet that begins with the label would be safer.
- The two hydration errors (a button in a button in the sidebar) are in the console of every page.
