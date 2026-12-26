# Feature check of card #1053

<!-- prettier-ignore-start -->

## Merging no longer holds up the factory

**What was built**
- A product's check can be a list of named parts that run side by side, all to the end, each with its own result. The three starters use parts. Kobble's own full check now runs its parts side by side too, two at a time, so that the tests stay reliable.
- What Try it fixes on a card that merges by itself is tested once, in the merge line. A card that waits in Review is still tested first.
- Cards waiting to merge are tested together in one run, and main moves straight to the tested result. If the group is red, its cards go one by one.

**Fixed while checking:** the history of cards merged in a group kept "All tests" as still running, did not say who shared the run, and showed a card left out of the group as tested. It now shows the right result, with "Tested together with #…".

**How to try it:** on the Factory page, press Merge on three or four cards in Review, one after another.

**Seen in the demo:** a group of three tested and merged together; Stop on the middle card; a red group whose good cards then merged alone; the words in English, German at phone width, and Italian.

**Not measured:** how much faster Kobble's full check is. This computer was running at a load of about 20 to 25 during the check.

Kobble's own `product.json` still names one command, because the released factory that builds Kobble cannot read a list of parts yet.

## Proof

Not proven: promises 11, 12, 13, 14, 15.

1. Cards that wait to merge are tested together: three waiting cards need one run, and all reach main.
   - **Did:** Made four ready-to-merge cards in the demo and pressed Merge on each in the running page.
   - **Mocked:** The demo's code host on this computer in place of GitHub, and made-up cards.
   - **Saw:** #916 went alone. #917, #918 and #919 were tested once together and all became Done. Main went to the tested commit in one step, each pull request showed Merged with its own commit, and each card's note named the other two.
     ![](issue-1053-check-group-2.png)
   - **Verdict:** Proven
2. A card in the merge line says what happens to it, naming the others when it is in a group, in English, Italian and German.
   - **Did:** Watched groups in the page in English, in German at 390 px and in Italian at computer width.
   - **Saw:** 'Running all tests, together with #918 and #919', 'Alle Tests laufen, zusammen mit #926 und #927', 'Eseguo tutti i test, insieme a #930'. Nothing was wider than the phone screen.
     ![](issue-1053-check-group-2.png)
     ![](issue-1053-check-de-together.png)
     ![](issue-1053-check-it-together.png)
   - **Verdict:** Proven
3. A red group says so, is dissolved, and its cards go one by one: the good ones merge, the red one does not, and no agent fixes the group.
   - **Did:** Pressed Merge on a card, then on two good cards and one with failing tests (German, phone width).
   - **Saw:** 'Rot zusammen mit #925 und #927, wird jetzt einzeln getestet'. #925 and #927 then merged alone. #926 stayed in Review; I stopped it when its own turn began, so no AI fix was run.
     ![](issue-1053-check-de-red.png)
   - **Verdict:** Proven
4. Stop on one card of a group takes it out, and the others start again without it.
   - **Did:** Pressed Stop on the middle card (#922) while its group of three ran the tests.
   - **Saw:** #922 stayed in Review with 'Stopped, as you asked: nothing was merged.' #921 and #923 showed each other only, then merged together.
     ![](issue-1053-check-stop.png)
   - **Verdict:** Proven
5. Every card of a group keeps its own run in the history, with what it shared.
   - **Did:** Read the demo's run history after groups, found it wrong, fixed it, restarted the server and merged #931 to #933.
   - **Saw:** Before: 'All tests' stayed running and nothing named the others. After: #932 shows All tests passed, 'Tested together with #933.', then Merge passed. merge-group.test.ts now asserts this and passes.
   - **Verdict:** Proven
6. Clashes (with main, or between two cards of a group), a restart during the tests and main moved by another computer are handled, and main never holds untested code.
   - **Did:** Read and ran packages/server/test/merge-group.test.ts (9 tests, all pass).
   - **Saw:** The tests assert that a clash with main is settled before the group runs, the later of two clashing cards goes in the next round, the same group goes on after a restart, a moved main means testing again, and main's tree is one that was tested.
   - **Verdict:** Proven
7. The parts of a check run side by side, a part that needs another waits for it, all run to the end and every red part is named with its own output; a product with one command works as before.
   - **Did:** Ran 'software-factory verify' on a scratch product with four timed parts, two of them red. Ran verify-parts, check-parts and starter-parts tests.
   - **Saw:** build, lint and types started within 30 ms of each other and tests only after build ended; the whole run took 5 s; lint and types were both listed as failed with their own output. The demo's one-command product merged as before. The tests cover one core and twelve.
   - **Verdict:** Proven
8. The push hook runs the parts side by side too.
   - **Did:** Ran the command the hook runs, 'software-factory verify --pushed', with a pushed commit on its input, in the same scratch project.
   - **Mocked:** A scratch git project and the hook's input typed in; nothing was pushed.
   - **Saw:** The same side-by-side run, both red parts named, exit 1.
   - **Verdict:** Proven
9. An unreliable test never hides another red part, and after a red round only what failed, or what the fix touched, runs again.
   - **Did:** Read and ran packages/server/test/check-parts.test.ts.
   - **Saw:** A test part that passes alone is excused while a red lint beside it stays red; running the tests part again runs the build it needs first.
   - **Verdict:** Proven
10. What Try it fixed is tested once: a card that merges by itself only in the merge line; one that waits in Review before Review; nothing changed means no further run; going back to the tests is not a red step.
   - **Did:** Read and ran packages/server/test/tested-once.test.ts, which drives the real build line and git with a stand-in agent.
   - **Mocked:** A stand-in for the agent and for the check command.
   - **Saw:** The merging card's tests ran once before Try it and once on the merged code; the Review card was tested before Review; an unchanged card ran no more tests; no failed steps. Not watched in the running page with the real AI.
   - **Verdict:** Proven
11. Kobble's full check is clearly faster (about 4 to 5 minutes instead of 7), measured three times alone and three times beside two building cards, and written on the card's page.
   - **Verdict:** Not proven: No before and after timing exists: the computer was at a load of about 20 to 25, and a run takes longer than this check has.
   - **Look at:** How long Kobble's full check takes
   - **Try it:** On a quiet computer, run 'npm run verify:all' on main and on this branch, three times each.
   - **Should see:** About 7 minutes before and 4 to 5 after.
12. No test becomes unreliable because another part runs beside it.
   - **Verdict:** Not proven: I did not run the whole test suite beside the other parts; only the test files near the change.
   - **Look at:** Test failures that pass when run again
   - **Try it:** Watch the checks of the next few cards for tests that fail only in the full run.
   - **Should see:** No new 'Unreliable test' cards.
13. On real GitHub, every pull request of a group shows as merged and each card is Done with its note; where GitHub cannot do it, cards merge one by one.
   - **Verdict:** Not proven: This copy has no GitHub access; only the code host on this computer was tried.
   - **Look at:** Two cards waiting to merge at once on GitHub
   - **Try it:** After the release, press Merge on a card, then on two more while it is still merging.
   - **Should see:** Both later pull requests show Merged and both cards are Done, each naming the other.
14. A new product made from a starter runs its parts end to end.
   - **Verdict:** Not proven: No new product was made and installed; only the starters' settings are tested.
   - **Look at:** The first check of a newly made product
   - **Try it:** Make a new web app with Kobble and run 'npx software-factory verify' in it.
   - **Should see:** Every part runs, several at once, and all pass.
15. When it is done, issues #1047, #1032, #1020, #1001 and #989 are closed if what they describe is gone.
   - **Verdict:** Not proven: There is no GitHub access here, so none was read or closed.
   - **Look at:** Those five issues
   - **Try it:** After merging, open each and close it if the red 'Open the pull request' step no longer happens.
   - **Should see:** All five closed.

## Feature check limited

No GitHub access, and too little time and too busy a computer for the timing: real GitHub group merging, speed and reliability of Kobble's full check, a new product from a starter and closing the five issues were not tried.

## Not checked

- Kobble's own full check prints one command's output, so a long red part may be shortened on the card; not looked at with a real failure.
- One round of AI fixing for a red card in the merge line (unchanged by this card).

## Next step

Testing and merging cards together worked in the demo, and a history fault I found is fixed. How much faster it is, and group merging on real GitHub, were not seen: watch the first two cards that wait together after the release.

<!-- software-factory:check {"promises":[{"promise":"Cards that wait to merge are tested together: three waiting cards need one run, and all reach main.","verdict":"proven","did":"Made four ready-to-merge cards in the demo and pressed Merge on each in the running page.","saw":"#916 went alone. #917, #918 and #919 were tested once together and all became Done. Main went to the tested commit in one step, each pull request showed Merged with its own commit, and each card's note named the other two.","mocked":"The demo's code host on this computer in place of GitHub, and made-up cards.","screenshots":["factory/runs/issue-1053-check-group-2.png"]},{"promise":"A card in the merge line says what happens to it, naming the others when it is in a group, in English, Italian and German.","verdict":"proven","did":"Watched groups in the page in English, in German at 390 px and in Italian at computer width.","saw":"'Running all tests, together with #918 and #919', 'Alle Tests laufen, zusammen mit #926 und #927', 'Eseguo tutti i test, insieme a #930'. Nothing was wider than the phone screen.","doubts":[7],"screenshots":["factory/runs/issue-1053-check-group-2.png","factory/runs/issue-1053-check-de-together.png","factory/runs/issue-1053-check-it-together.png"]},{"promise":"A red group says so, is dissolved, and its cards go one by one: the good ones merge, the red one does not, and no agent fixes the group.","verdict":"proven","did":"Pressed Merge on a card, then on two good cards and one with failing tests (German, phone width).","saw":"'Rot zusammen mit #925 und #927, wird jetzt einzeln getestet'. #925 and #927 then merged alone. #926 stayed in Review; I stopped it when its own turn began, so no AI fix was run.","screenshots":["factory/runs/issue-1053-check-de-red.png"]},{"promise":"Stop on one card of a group takes it out, and the others start again without it.","verdict":"proven","did":"Pressed Stop on the middle card (#922) while its group of three ran the tests.","saw":"#922 stayed in Review with 'Stopped, as you asked: nothing was merged.' #921 and #923 showed each other only, then merged together.","screenshots":["factory/runs/issue-1053-check-stop.png"]},{"promise":"Every card of a group keeps its own run in the history, with what it shared.","verdict":"proven","did":"Read the demo's run history after groups, found it wrong, fixed it, restarted the server and merged #931 to #933.","saw":"Before: 'All tests' stayed running and nothing named the others. After: #932 shows All tests passed, 'Tested together with #933.', then Merge passed. merge-group.test.ts now asserts this and passes."},{"promise":"Clashes (with main, or between two cards of a group), a restart during the tests and main moved by another computer are handled, and main never holds untested code.","verdict":"proven","did":"Read and ran packages/server/test/merge-group.test.ts (9 tests, all pass).","saw":"The tests assert that a clash with main is settled before the group runs, the later of two clashing cards goes in the next round, the same group goes on after a restart, a moved main means testing again, and main's tree is one that was tested."},{"promise":"The parts of a check run side by side, a part that needs another waits for it, all run to the end and every red part is named with its own output; a product with one command works as before.","verdict":"proven","did":"Ran 'software-factory verify' on a scratch product with four timed parts, two of them red. Ran verify-parts, check-parts and starter-parts tests.","saw":"build, lint and types started within 30 ms of each other and tests only after build ended; the whole run took 5 s; lint and types were both listed as failed with their own output. The demo's one-command product merged as before. The tests cover one core and twelve."},{"promise":"The push hook runs the parts side by side too.","verdict":"proven","did":"Ran the command the hook runs, 'software-factory verify --pushed', with a pushed commit on its input, in the same scratch project.","saw":"The same side-by-side run, both red parts named, exit 1.","mocked":"A scratch git project and the hook's input typed in; nothing was pushed.","doubts":[5]},{"promise":"An unreliable test never hides another red part, and after a red round only what failed, or what the fix touched, runs again.","verdict":"proven","did":"Read and ran packages/server/test/check-parts.test.ts.","saw":"A test part that passes alone is excused while a red lint beside it stays red; running the tests part again runs the build it needs first."},{"promise":"What Try it fixed is tested once: a card that merges by itself only in the merge line; one that waits in Review before Review; nothing changed means no further run; going back to the tests is not a red step.","verdict":"proven","did":"Read and ran packages/server/test/tested-once.test.ts, which drives the real build line and git with a stand-in agent.","saw":"The merging card's tests ran once before Try it and once on the merged code; the Review card was tested before Review; an unchanged card ran no more tests; no failed steps. Not watched in the running page with the real AI.","mocked":"A stand-in for the agent and for the check command.","doubts":[6]},{"promise":"Kobble's full check is clearly faster (about 4 to 5 minutes instead of 7), measured three times alone and three times beside two building cards, and written on the card's page.","verdict":"not-proven","why":"No before and after timing exists: the computer was at a load of about 20 to 25, and a run takes longer than this check has.","doubts":[1],"look_at":"How long Kobble's full check takes","try_it":"On a quiet computer, run 'npm run verify:all' on main and on this branch, three times each.","should_see":"About 7 minutes before and 4 to 5 after."},{"promise":"No test becomes unreliable because another part runs beside it.","verdict":"not-proven","why":"I did not run the whole test suite beside the other parts; only the test files near the change.","doubts":[2],"look_at":"Test failures that pass when run again","try_it":"Watch the checks of the next few cards for tests that fail only in the full run.","should_see":"No new 'Unreliable test' cards."},{"promise":"On real GitHub, every pull request of a group shows as merged and each card is Done with its note; where GitHub cannot do it, cards merge one by one.","verdict":"not-proven","why":"This copy has no GitHub access; only the code host on this computer was tried.","doubts":[3],"look_at":"Two cards waiting to merge at once on GitHub","try_it":"After the release, press Merge on a card, then on two more while it is still merging.","should_see":"Both later pull requests show Merged and both cards are Done, each naming the other."},{"promise":"A new product made from a starter runs its parts end to end.","verdict":"not-proven","why":"No new product was made and installed; only the starters' settings are tested.","doubts":[4],"look_at":"The first check of a newly made product","try_it":"Make a new web app with Kobble and run 'npx software-factory verify' in it.","should_see":"Every part runs, several at once, and all pass."},{"promise":"When it is done, issues #1047, #1032, #1020, #1001 and #989 are closed if what they describe is gone.","verdict":"not-proven","why":"There is no GitHub access here, so none was read or closed.","look_at":"Those five issues","try_it":"After merging, open each and close it if the red 'Open the pull request' step no longer happens.","should_see":"All five closed."}],"limited":"No GitHub access, and too little time and too busy a computer for the timing: real GitHub group merging, speed and reliability of Kobble's full check, a new product from a starter and closing the five issues were not tried.","not_checked":["Kobble's own full check prints one command's output, so a long red part may be shortened on the card; not looked at with a real failure.","One round of AI fixing for a red card in the merge line (unchanged by this card)."],"next_step":{"answer":"safe","say":"Testing and merging cards together worked in the demo, and a history fault I found is fixed. How much faster it is, and group merging on real GitHub, were not seen: watch the first two cards that wait together after the release."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
