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

Round 1's change list is made (the checker's own commits already fixed the board chip, the wording and the stray full stop). Change 1: `provenOrStop` (`builder/not-proven.ts`) now stops a `done` check as `blocked` when its Result has no `### Proof`, when its proof list has a promise Not proven, or when the Result lists anything under `### Not checked` or `### Not proven`; a limited check is excused all but the missing Proof. Review reads `### Not checked` like `### Not proven` (`notProvenFor`). `builder/check-ends.ts` holds the step's ends: a branch that changes nothing has nothing to prove, so its check is skipped. Tests: `not-proven.test.ts` (a #571-shaped report, Not checked, limited), `proof-hand-over.test.ts` (the whole line stops on such a report). The builder tests' pretend checks now leave a Proof (`builder-stage.ts`: `leaveProof`, `withProof`). The guide (`proof.md`) and the docs say it. Change 2 (the chip after a server restart) is for the next check to look at on #900 and #901.

## Feature check (round 1)

### Promises

1. Re-running the check on #571's change (a report whose main promise sits under "Not checked") ends blocked, never done.
2. A card's report opens with "It works as intended: all N promises proven" and has one proof block per promise (steps, what was seen, screenshot).
3. The check lists every promise of the card before it tests (each line of "How we'll know", each behaviour, each state and edge case).
4. A card with one promise not proven ends blocked, never done.
5. A card in Review shows the proof list (promise, verdict, screenshot).
6. A card in Review with a promise not proven is marked yellow, and Merge asks first.

### Proof

Not proven: promises 1 and 6.

1. **Promise:** A #571-shaped report (no Proof, the main promise under "Not checked") ends blocked.
   - **Did:** Made a run file shaped like #571's report ("### Not checked: Visible data change in the frame: the prototype never reads the world") and asked the factory's own reading of it (`provenOrStop`, `notProvenFor`).
   - **Saw:** `provenOrStop` answered `null` (the step passes, done) and `notProvenFor` answered `[]`: nothing shows in Review, Merge does not ask.
   - **Verdict:** Not proven: the factory only stops a check whose Proof says "Not proven"; a report with no Proof, or a "Not checked" list, still ends done as before.
2. **Promise:** The report opens with the one sentence and has a proof block per promise.
   - **Did:** Read `check-feature/proof.md`, `SKILL.md` and `decide.md`; this Result follows them.
   - **Saw:** The guide says the sentence in these words, one block per promise (Promise, Did, Saw, Verdict), a screenshot before and after that really differ.
   - **Verdict:** Proven: the guide asks for it plainly and this Result is written that way.
3. **Promise:** The check lists every promise first.
   - **Did:** Read `SKILL.md` step 4 and `proof.md` section 1.
   - **Saw:** Both name each source (How we'll know, What to change, states, edge cases) and "nothing goes unlisted"; step 4 also asks for a setup that can show each one.
   - **Verdict:** Proven: the guide says it, and this check began with the list above.
4. **Promise:** One promise not proven ends blocked.
   - **Did:** Ran the new test `a check that says done with a promise not proven stops the card, unless it was a limited check` (a Proof with two promises not proven).
   - **Saw:** The step turns into `stop` with note `blocked`, naming the promises; a limited check and an all-proven Proof pass.
   - **Verdict:** Proven: for a Proof that says Not proven (there was no test of this before; I added it). See promise 1 for the report with no Proof.
5. **Promise:** Review shows the proof list (promise, verdict, screenshot).
   - **Did:** Opened the Factory page, then the demo's cards #900 and #901 in Review.
   - **Saw:** "What was proven" lists each promise with its verdict and reason; #901 reads "It works as intended: its one promise is proven." Screenshots render as thumbnails (the demo's cards have none, so I gave one card two through the browser to see them). ![#900](factory/runs/issue-623-card-900-panel.png) ![#901](factory/runs/issue-623-card-901-panel.png) ![with screenshots](factory/runs/issue-623-proof-screenshots.png)
   - **Verdict:** Proven: the list shows; that real screenshot links open from a pull request was not tried (no pull request here).
6. **Promise:** A card in Review with a promise not proven is yellow, and Merge asks first.
   - **Did:** Opened #900 (a promise not proven): the panel; the board; Merge (the demo card has no pull request, so I gave it one through the browser).
   - **Saw:** The panel shows a yellow "Not proven" box with the line; Merge opened "Something is not proven on this card. Merge it anyway?" with Merge anyway / Cancel. ![Merge asks](factory/runs/issue-623-merge-asks.png) But the board card #900 had **no yellow chip**: the board read the marks only while the builder was on (the demo's builder is off).
   - **Verdict:** Not proven: the board chip. Fixed while checking (below) and covered by a test, but the running demo server was started before the fix, so I did not see the chip; the next round must.

### Fixed while checking

- The board's yellow chip showed only while the builder was on (`board-work.ts`: with both lanes off the Review cards were never read). They are now read too (`unprovenIn`), with a test (`builder-switch.test.ts`).
- "Not proven: promises 2." for one promise, and "all 1 promises": the sentence now takes the singular (en, it, de) and joins several as "2 and 5".
- A promise ending in a full stop gave "again.: the prototype…" in the lines: the stop is dropped before the colon (test and demo cards adjusted).
- A test for `provenOrStop` (promise 4).

### Journeys

1. **A person wants to see what was proven on a card in Review.** Factory → card #900 / #901. The proof list, the yellow box and (with a pull request) the Merge question show; the console has only the "<a> cannot contain a nested <a>"-kind warning that every page load has (the sidebar's kobold buttons; not from this branch).
2. **A person wants to see which cards need a look on the board.** Factory board with the builder off: no mark on #900 before the fix (the finding above).
3. **A person wants to merge a card with a promise not proven.** Merge asked first; Cancel keeps it. I did not press Merge anyway (the demo has no pull request).

Reach: the board card, the card panel, the review words in en/it/de, merge. Not compared with main: the card adds new screens' parts, it does not change others.

### Change list (back to implementing)

1. **A report with no Proof, or with a "Not checked" list, must not pass as done.** Where: `provenOrStop` in `builder/not-proven.ts` (called from `build-line.ts`), and `notProvenFor` (reads only `### Not proven`). Evidence: a run file shaped like #571's report (`### Not checked` holding "Visible data change in the frame …", no `### Proof`) gives `provenOrStop → null` and `notProvenFor → []`: the step ends done and Review shows nothing, which is exactly what #571 did. Make a check-feature step that ends `done` with no Proof section (or an unlimited check with a non-empty `### Not checked` section) stop as blocked, saying "the check did not prove every promise", and let the Review mark read a `### Not checked` list like `### Not proven`. Keep the limited-check exception. Add the test; check how many existing build-line tests answer `done` with no Proof and give their run files one.
2. After the first, look again at the board chip with the demo server restarted (promise 6).

### Noticed

- Every page load logs a React warning "<a> cannot contain a nested <a>" (the sidebar's navigation and kobold buttons); not from this card.
