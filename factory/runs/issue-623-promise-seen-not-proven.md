# The feature check proves every promise of the card, one by one, or blocks

Card [#623](https://github.com/danielplan/software-factory-core/issues/623).

## Plan

(The card's agreed plan.)

- **List every promise first.** The check writes the card's promises as a numbered list (each line of "How we'll know", each behaviour in "What to change", each state and edge case the plan names) before testing.
- **Prove each one.** Per promise a block: Promise, Did, Saw (screenshot before/after that really differ, or values), Verdict (Proven / Not proven, and why). A reload, a version or an API answer is never proof.
- **Says it plainly.** The Proof opens with "It works as intended: all N promises proven" or "Not proven: promises 2 and 5".
- **Done only when all are proven.** One not proven: `back` (build wrong) or `blocked` (no setup can show it), never `done`; a setup that cannot show a promise is replaced by one that can, or blocks.
- **Proof shows at merge.** The card in Review shows the proof list and a yellow mark for anything Not proven or a builder's "not tested" touching a promise; Merge (also merge all, Sprocket's) asks first.
- Update the check-feature guide, add a lesson.

## Reach

- Server: `builder/not-proven.ts` (reads the run file's Proof and `### Not proven` sections, the builder's description), `builder/protocol.ts` (the `not-proven` and `proof` marks on the review-ready note), `builder/hand-over.ts` (writes them, no merge on green), `builder/build-line.ts` (a `done` check with a Not proven promise is stopped as blocked, except a limited check), `builder/board-work.ts` + `factory-view.ts` + `api.ts` (the board card's `notProven`), `factory-card.ts` (the panel's `notProven` and `proof`), `merge-routes.ts` (refuses without `anyway`; merge all skips), `support-board-buttons.ts` (Sprocket's `merge_card` input `anyway`), `flow-steps.ts` (the step's words).
- Dashboard: the board card's yellow chip (`card-chip.ts`, `status-sign.tsx`), the card panel's proof list (`proof-list.tsx`, `proof-view.ts`), Merge asking first (`pull-request.tsx`), words in en/it/de.
- Skills: check-feature (`SKILL.md`, new `proof.md`, `journeys.md`, `limited.md`), the factory's `board.md` (the description's `### Not proven`), demo; copies in `.claude/skills` and `.agents/skills`.
- Docs: feature-check, merging, limited-feature-check pages; the lesson `prove-every-promise.md`.
- Demo: `scripts/kobble-demo-board.ts` seeds two cards in Review (#900, #901) with a proof list, one with a promise not proven.

## Decisions

- Two hidden marks on the review-ready note (like `until` and `held-in`): `not-proven` (the lines, drives the yellow mark and the merge ask) and `proof` (the list with screenshot links, for the panel). The note itself is where the board, the panel and the merge read it from, so nothing is stored apart.
- A verdict that does not begin with "Proven" counts as Not proven.
- The factory enforces the rule, not only the guide: `provenOrStop` turns a `done` check with a Not proven promise into `blocked`. A limited check is the one exception (its untried promises are the owner's to try in Review).
- The Board gallery (X-6) holds the exploration board's cards, not the Factory page's, so it gets no hard case; the demo board's two Review cards do that job for the Factory page.
- No migration: skills are replaced as a whole at every upgrade and nothing a company writes by hand changes. A company's next upgrade brings the new skill files.

## Not seen

I did not open the page in a browser this session (background commands are off, so a product I start does not outlive its command). The chip, the proof list and the Merge ask are covered by tests of their logic and by type check and lint; the feature check should look at the demo's cards #900 and #901 in Review.

## Refactor

Reviewed the diff against its callers (hand-over, build line, board work, merge route, panel, dashboard). One change: reading a card's run files was written twice (`limited-check.ts` and `not-proven.ts`); both now use `runTexts` in `run-sections.ts`, and `limited-check.ts` shrank to its heading. `reviewReadyNote` takes `Proof | null` instead of `ReturnType<typeof proofFor>`. No behaviour change; the not-proven, limited-check, hand-over and merge tests, lint and knip pass.

## Later

- `not-proven.ts` holds the run-file reading, the thread reading and `provenOrStop`; split the proof parsing out if a second format ever needs it.
- The Merge ask and the proof list both print the not-proven lines; share one small component if a third place needs them.

## Handoff

Built: server marks and reading, the guard, the merge refusal and Sprocket's `anyway`, the dashboard chip, proof list and ask, the skills, docs and lesson, the demo cards. Next: the checks, then the feature check.
