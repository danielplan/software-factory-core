# Four steps: build, all tests, try it, merge (card #940)

Card: <https://github.com/danielplan/software-factory-core/issues/940>. The agreed plan is on the card.

## Plan and checks

- The line: take, sync, check-main, Build (`implement`), All tests (`checks`), Try it (`check-feature`), pull request, proven, Merge. `flow-steps.ts`.
- What is kept with a card's run: `builder/kept.ts` (tested code, what Build said, where Try it looked).
- Unreliable tests: `builder/unreliable.ts`, `commands.testFile`.
- Team lines: retired names load and are taken out by the 0.16.6 upgrade.
- Decision 0115; the build line's page is `docs/reference/features/build-line.md`.

Choices made while building:

- Open the pull request also asks whether this code was tested, so a fix made while trying is never pushed or left in Review untested.
- The root `verify:all` runs the tests last: a check after a failed test never ran.

## Refactor

Reviewed the production changes against their callers: the line and its new files (`try-step.ts`, `kept.ts`, `unreliable.ts`, `lines-steps.ts`), All tests, the hand-over and merge. Changed:

- A second look was told to find its earlier result with `git show <commit>`, which need not show it; it now names the file at that commit. The note also says it is asked again whether or not it sent anything back.
- Smaller: what is kept has a typed `set`, one helper less in `try-step.ts`, a simpler rerun loop, two stale comments.

Left: the map's phase names sit at a fixed height, so a team or extension adding more arrows back over the top would need it worked out from the arrows.

## Reach

The "How it builds" map and its History (older runs keep the names of Refactor and Record learnings), the stage line on a card, the team's lines, the upgrade, every skill that names the order.

## Time compared with the 8 cards of 24 December

Not measured: no real card has gone through the new line yet. Those cards spent about 12% of the time building, 45% on tests, their waiting and the check of main, and 34% trying out. To compare, take the step times of the first cards after the upgrade from How it builds, History. Part of any gain in the test share comes from cards #883 (no check of main after the merge) and #939 (tests side by side).

## Screenshots

The map with everything in view: `issue-940-map-en.png`, `issue-940-map-de.png`, `issue-940-map-it.png`, and at phone width `issue-940-map-phone.png` (it pans).

## Fixed while checking

- A factory restart during Build or Fix the checks could leave changed code untried: it now counts as changed while those run (`build-line.ts`, `watched`).
- A card from before 0.16.6 stopped at the feature check would have been tried before its tests: it now runs All tests first (`only-pull-request.ts`).
- The builder's guide (`factory/board.md`) still told Build to run the whole verify command, against the card's "only the tests near its change".
- "goes back to implementing" in Try it's description; "Implement and Refactor are skipped" in `review-answer.md`.
- Tests added to `four-steps.test.ts`: a clash with main, restarts after All tests and after Try it, a card stopped at the old feature check.

## Journeys

1. **The map.** How it builds, at 1700 and 390 px, in English, German and Italian (panned to see all of it). Build, All tests, Try it, Merge and the five ways back are there; no console errors (one React Flow attribution warning).
2. **A small server-only card in the demo** (#913, "unknown paths answer not found"), real Claude. Build (2.7 min, ending with tidying and the knowledge pages), All tests, Try it (50 s, proofs name tests, no screenshots; it found and fixed a `//` crash), then the pull request refused the changed code, All tests again, Try it passed by ("tried already"). Orders has no `verify` command, so All tests ran no test there and the card waits in Review.
3. **A team line naming Refactor and Record learnings** in the demo's `factory/lines.json`: it loaded and showed under How it builds; the upgrade step took the names out and said so in one line.
4. **An unreliable test**, a temporary one that fails only the first time, with this product's real `testFile` command and the factory's own code: passed, one Backlog card after two failures; red when it fails both times.

## Sent back: Try it after the owner's Merge or Resolve

Those jobs walked only the runner's steps. Now their line has Try it after All tests, run only when the product was changed since it was tried. Nothing is built there, so changes it asks for, or something newly open, bring the card back to Review (`try-step.ts`, `proven-step.ts`); what it found is kept (`kept.again`) over a restart. A card in Review from before 0.16.6 counts as tried. Behaviour tests in `four-steps.test.ts`.

## Later

- A clash found just before All tests hands the fixer a prompt with no open merge and no file names (`newest-main.ts` with `build-agent.ts`'s `prepared: true`); main does the same.
- A card tried on another computer keeps no record of it here, so a Merge or Resolve pressed here does not try it again after a clash.
- The full map is wider than the dialog at 1700 px: Merge and Done need a drag.
- Bringing main in: `docs/decisions/index.md` clashed (every card adds to it; this card's decision is now 0115), and `docs/reference/features/factory.md`, a page already over the long-page hint, is a candidate to split.

## After bringing main in

Type check, the tests near the line (91, board chips and map layout among them) and the map in the running page at computer width: green, no console errors. The Board gallery (X-6) holds exploration cards only, none with a build step, so the step names do not show there.

A second look after bringing main in (the build line's new parts): no new responsibility to split, and the files are within their limits. Changed only comments that still named Implement or "main moved", and All tests asks GitHub for the base branch only when it runs the tests.

## Second feature check

Sent back: after the owner's Merge (or Resolve) on a card in Review, a clash
with main or red tests that change the product are followed by all tests but
not by Try it, against the plan's rule "unless the product was changed for
this card since it was tried". It was listed under Later as old behaviour;
the plan asks for it.

Journeys:

1. The map in English, German and Italian, at 1700 and 390 px.
2. Demo #913 (server only, real Claude): Build, All tests, Try it (no browser,
   tests named), pull request, Review.
3. Demo #914 (a bug): Try it said the cause was corrected. Its Merge moved
   main; Merge on #913 clashed, ran all tests again and merged without Try it.
4. The same with a clash in product code (a temporary test): `tests 2`, then
   Done, no Try it.
5. A team line naming the retired steps loaded; the upgrade step took them out.
6. A covered-up bug fix given to a fresh agent with the new check skill: sent
   back, naming the cause.

Not yet done: a check that reaches the 15 minutes.

## Third feature check

The Try it after the owner's Merge works, with real Claude.

Fixed while checking: changes that second look asks for did not show on the
card (no Proof on the note, so the answer was dropped): no "Something is
broken", no button to send it back, and Merge did not ask. `decideAnswer`
now keeps "broken" without a Proof.

Journeys:

1. The map in English, German and Italian, at 1700 and 390 px; a team line
   naming the retired steps.
2. Demo, real Claude: two server-only cards changing the same file, each
   through Build, All tests, Try it to Review.
3. The server restarted during Try it: Build not repeated, All tests passed
   "on this code already", Try it made again.
4. Merge on one, then on the other: clash, Resolve conflicts, All tests,
   Try it, Review ("something is open that was not").
5. The changes-asked note put on that card (the agent's answer stood in):
   broken, Merge asks, Send back puts it in To do.
6. Fresh agents with the new check skill: a covered-up fix sent back; with a
   made-up clock past 15 minutes, a limited check naming what was not tried.

## Later

- After the owner's Merge, "not checked" lines are compared word for word, so
  the same gap said in other words brings the card back to Review once.
- The Live tab of a Merge or Resolve lists Build and Check if main fixes it as
  to come, though that walk has neither (as before this card).
