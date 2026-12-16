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
