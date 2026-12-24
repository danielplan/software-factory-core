# Kobble's own tests pass, and a card says "every check passes" only when checks ran

Card [#677](https://github.com/danielplan/software-factory-core/issues/677), again after #667 (taken back out).

## Plan and checks

1. All tests pass on main.
2. A card that changes Kobble (a product, or a shared package) is checked before its pull request.
3. A card never says "every check passes" when no check ran: it says "No checks ran", why and what to add.

## Found on main before building

- #847 and #775 already fixed item 1's causes (`hand-off-check` passes) and gave the server `verify:all` with `alsoChecks`.
- The builder's `checksFor` did not read `alsoChecks`: a card on `packages/core` alone ran no check and said every check passed.
- #667's "no checks" words were not there.

## Built

Carried over from `factory/issue-667`: `counts` (builder reads `alsoChecks`), `no-checks.ts` and its callers, the page and panel words, the tests. `hand-over.ts` redone by hand on its new shape (not checked list included). `scripts/verify-kobble.ts` is left out: main runs `verify:all`.

## Reach

- `checksFor` / `checksAgain`: a round's check, the recheck after a fix, merge on green's check on main.
- The sentences: ready for review, left for review, merged, built again, main brought in; the card history line and panel headline (en, de, it).
- `alsoChecks` already in the core's product schema and `software-factory verify`: no new field, no migration.

## Later

- A card that changes only `docs/` runs no product's check (it says so).

## Checked

- Affected tests (113, then 151 in 25 server files), dashboard tests and `no-company` (453): all pass. Format, lint, type check, knip, borders, docs checks: pass. The full `verify:all` is left to the factory.
- Page: the history of demo card #44 with the new note reads "Ready for review" (`issue-677-card-history.png`). The note was written by hand into the demo project (`build-3-demo-server`).
- The page shows such a note only by its kind: the reason and the advice are in the card's comment, not on the page.

## Refactor

Reviewed the diff against main, the callers of `checksFor`, `touches` and `openOrUpdate`, and the tests.

- Done: the folders a product's check covers are worked out in `touches.ts` alone (`alsoFolders`, `touchesAny`); `ADD_A_CHECK` is no longer exported. Same behaviour.
- Left: `software-factory verify` reads `alsoChecks` itself, on absolute paths given by the caller; the library check covers a product's own folder only, on purpose.

## Result (feature check)

A card now says "every check passes" only when checks ran. Otherwise it says no checks ran, why, and what to add. A product's `alsoChecks` folders count for the builder's checks. The card history says "Ready for review" and "Merged by itself".

### Try it

- **Open:** /factory

### Proof

Not proven: promises 1.

1. **Promise:** Kobble's own tests pass, so main passes its checks.
   - **Did:** Ran the test that failed on main (`hand-off-check`), the two new test files and `card-view.test.ts`. I did not run the whole suite: the factory runs it next.
   - **Saw:** 23 of 23 pass.
   - **Verdict:** Not proven: only these files were run here, not the full `verify:all`.
   - **Look at:** The checks on main after this card is merged.
   - **Try it:** Merge the card, then open the Factory page.
   - **Should see:** No new card saying that main fails Kobble's server.
2. **Promise:** A change to a shared folder is checked before its pull request.
   - **Did:** In the demo project, card #913 gave the orders service a check command and `"alsoChecks": ["shared"]`, and I merged it on the page. Card #914 then changed only `shared/closing.txt`, built by the real builder.
   - **Mocked:** The demo's local board and git stand in for GitHub; the orders check command only prints a line.
   - **Saw:** #914 said "Built, and every check passes, but not everything was checked, so it is not merged by itself." Its pull request says the orders check printed "orders checked". For Kobble's own files, `checksFor` on this copy picks the server's `verify:all` for a change in `packages/core`, `launcher`, `server` or `dashboard`.
     ![The shared-only card](factory/runs/issue-677-shared-only-card.png)
   - **Verdict:** Proven: a change in the shared folder alone ran the check.
3. **Promise:** When no check ran, the card never says "every check passes": it says no checks ran, why, and what to add.
   - **Did:** Card #912 ("Add a closing line to the README", a file in no product) went through the real builder to Review. I then asked on the card to merge it, and the builder merged it.
   - **Mocked:** The demo's local board and git stand in for GitHub.
   - **Saw:** Ready for review: "Built, but no checks ran (the changed files are in no product), and the feature check could only look at part of it and not everything was proven, so it is not merged by itself. … Add a `verify` command to the product's `product.json` (or name the folder in `alsoChecks` of the product that checks it), so a card is checked before its pull request." Merged: "… is merged: the team chose to merge on green. No checks ran (the changed files are in no product), so nothing was checked before the merge or on main after it." and the same advice. I read both in the card's comments (`card show 912`): the page does not show a note's text. The sentences for "could not merge", "main moved on" and "main brought in" did not come up here; tests cover "could not merge" and "main brought in".
   - **Verdict:** Proven: both sentences the real run wrote say that no checks ran, why, and what to add.
4. **Promise:** When checks ran, the card says what it said before.
   - **Did:** Built card #913 (it changes the orders service, which has a check command) with the real builder.
   - **Saw:** "Built, and every check passes: … is ready for your review." The page showed "Ready to merge".
     ![The checked card](factory/runs/issue-677-checked-card.png)
   - **Verdict:** Proven: the sentence is unchanged and nothing says that no checks ran.
5. **Promise:** The card history on the page never claims that checks passed, in English, Italian and German.
   - **Did:** Opened the Activity tab of #912 in each language.
   - **Saw:** "Ready for review" and "Merged by itself"; "Bereit zur Prüfung" and "Von selbst zusammengeführt"; "Pronta per la revisione" and "Unita da sola".
     ![English](factory/runs/issue-677-merged-history.png)
     ![German](factory/runs/issue-677-history-912-de.png)
     ![Italian](factory/runs/issue-677-history-912-it.png)
   - **Verdict:** Proven: all six lines were on screen.

### Journeys

1. **A card that changes a file no check covers.** Card #912 made with the `card` command, moved to To do, builder switched on: it reached Review, then was merged by the builder on request. Its history is shown above.
2. **A product names a shared folder.** Cards #913 (built, merged with the page's Merge button) and #914 (only the shared folder) reached Review with "every check passes".
3. **The changed history words** in three languages (above); the language is back to "As the browser". No console errors. The builder is switched off. In the demo project: cards #912 to #914; #48 and #49 are moved to Backlog.

### Feature check limited

Full test suite not run here (the factory runs it).

- All tests on main: see promise 1.

### Later

- On the "This computer" board the page does not show a note's text, so "No checks ran" and why can be read only in the card's comment.
- Kobble's own factory runs the release it pins, so its cards say this only after its next upgrade.
- In the demo, #912's feature check could not start the products: a program from a deleted demo copy still held port 20399.

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** Cards now say when nothing was checked, and this was seen working with real demo cards. The full set of Kobble's tests was not run in this check; the factory runs it before the pull request. After merging, look that main still passes.

## Fix the checks (round 1)

`situation-switch.test.ts` read `situation.txt` as soon as it existed, before the reset command had written into it (`'' !== 'first-visit'`). Reproduced with a one-second pause in the stand-in command. The test now waits for the run to show the new situation, then reads the file; its assertions are unchanged.
