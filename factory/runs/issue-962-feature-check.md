# Feature check of card #962

<!-- prettier-ignore-start -->

Merge now does the whole job on the spot. It brings in main, has an agent settle a clash, runs all tests and merges, while the card stays in Review and says where it is. Stop works until the merge itself, Resolve does the same without merging, merges go one at a time, and a merge carries on after a restart. `card merge <number>` and Sprocket do the same, and ask first about anything not proven.

Checked with real merges in the demo, with the real AI: demo cards #913, #914 and #915, which all changed the README heading. One small fix during the check: in a narrow column the Stop button now moves to its own line.

## Proof

Not proven: promises 22, 23.

1. Merge means merged: you press Merge once, main is brought in, a clash is settled, the tests run and it is merged, without the card going back to To do.
   - **Did:** In the demo, pressed Merge on demo card #915, which clashed with main, after answering its one question.
   - **Mocked:** The demo's 'This computer' code host stands in for GitHub; its cards were built by the demo's builder with the real AI.
   - **Saw:** The card stayed in Review, showed 'Settling 1 file', 'Running all tests', 'Merging', then was in Done. Main's heading read '# Acme Tools (since 1990)'.
     ![](issue-962-r4-settling.png)
     ![](issue-962-r4-after-restart.png)
   - **Verdict:** Proven
2. A card whose branch already holds the newest main, with tests passed on it, is merged at once.
   - **Did:** After Resolve on #914, opened its panel and pressed Merge.
   - **Saw:** The card went from Review to Done in under a second, with no merge line.
   - **Verdict:** Proven
3. Main moved on without a clash: it is brought in, all tests run once and it is merged, with no agent.
   - **Did:** Read and ran merge-job.test.ts, 'main moved without a clash: brought in, all tests once, merged, no agent'.
   - **Saw:** It asserts the steps sync, checks, merge, no agent prompt, one test run, and that the tested code is what main holds afterwards.
   - **Verdict:** Proven
4. A clash is settled by an agent keeping what both sides meant, and the card says in a line or two what it changed.
   - **Did:** Pressed Resolve on #914, whose heading change clashed with the newly merged heading; read the card afterwards.
   - **Saw:** The card said: 'I settled the README heading as "# Acme garden shop (since 1990)", keeping main's new shop name and this card's " (since 1990)"'.
   - **Verdict:** Proven
5. A clash the agent cannot settle leaves the card in Review with one clear question, and nothing is merged.
   - **Did:** Pressed Merge on #915, whose heading contradicted main's; read the question box, then clicked answer A.
   - **Saw:** The board asked: 'should it be "# Acme Tools" (this card, #915) or "# Acme garden shop" (card #913, already on main)?' with two answers. Main was untouched, and after answering the card stayed in Review.
     ![](issue-962-r4-question.png)
   - **Verdict:** Proven
6. Red tests are fixed by the agent in one round; still red, the card stays in Review with a question and nothing is merged.
   - **Did:** Read and ran merge-job.test.ts, 'tests red once: fixed in one round, then merged' and 'tests red twice: Review with one question, nothing merged'.
   - **Saw:** Once red: steps sync, checks, fix-checks, checks, merge and Done. Twice red: the card stays in Review saying the tests are still red after one round, and main is unchanged.
   - **Verdict:** Proven
7. Nothing else runs again: no check whether main fixed it, no Build and no Try it, and exactly the code that passed all tests is merged.
   - **Did:** Ran merge-job.test.ts and read the demo's records of the merge runs of #914 and #915.
   - **Saw:** The tests assert only sync, settle, tests and merge steps and that main's code equals the tested code. The demo's merge runs listed only sync, resolve-conflicts and checks steps.
   - **Verdict:** Proven
8. If main moves on during the tests, it starts again from there, three times at most, then says so.
   - **Did:** Read and ran merge-job.test.ts, 'main moving during the tests: it starts again from there, three times at most'.
   - **Saw:** One move: two test runs and merged. Always moving: four test runs, then Review saying 'Main moved on' happened 4 times.
   - **Verdict:** Proven
9. It does not wait: it merges with every place taken, with Bolt switched off and while Kobble waits to restart, and a restart waits for it.
   - **Did:** Read and ran merge-job.test.ts, 'with the builder off, waiting to restart and no free place, the merge runs'.
   - **Saw:** It asserts the board counts as busy while merging (so a restart waits), the card ends in Done, and the board is free afterwards.
   - **Verdict:** Proven
10. One merge at a time: others pressed meanwhile say 'Merges after #N', and three pressed at once all merge one after the other.
   - **Did:** Pressed Resolve on #914 and then Merge on #915; ran merge-job.test.ts, 'three merges pressed at once'.
   - **Saw:** #915 showed 'Merges after #914' for about 11 seconds, then started. The test merges all three in turn with the last tested code on main. 'Fixing the tests' was seen only with a state put into the page.
     ![](issue-962-r4-queue.png)
   - **Verdict:** Proven
11. The card stays in Review and says where it is as it happens: Bringing in main, Settling files, Running all tests, Merging, then it is in Done.
   - **Did:** Watched the cards on the Factory page during real merges of #914 and #915, without reloading.
   - **Saw:** The lines changed on their own: 'Settling 1 file', 'Merges after #914', 'Running all tests', 'Bringing in main', 'Merging', then Done. The demo's tests take almost no time, so the test line lasted about a second.
     ![](issue-962-r4-queue.png)
     ![](issue-962-r4-settling.png)
   - **Verdict:** Proven
12. It can be stopped until the merge itself.
   - **Did:** Pressed Stop on #915 while it showed 'Settling 1 file'; ran merge-job-stop.test.ts for Stop while settling, testing, fixing and merging.
   - **Saw:** The line was gone after 1.4 seconds, the card stayed in Review saying 'Stopped, as you asked: nothing was merged', and main was unchanged. The tests show a stop during a test run merges nothing, and Stop is refused while merging.
     ![](issue-962-r4-stopped.png)
   - **Verdict:** Proven
13. What was settled before a Stop is kept.
   - **Did:** Ran a short throwaway test: stopped a merge during its tests, after the clash was settled, then merged again.
   - **Mocked:** A stand-in agent and code host, as in the card's own merge tests.
   - **Saw:** The second Merge needed no new agent turn and merged. A clash stopped while still being settled is redone, as only finished work is kept.
   - **Verdict:** Proven
14. A merge carries on after a restart.
   - **Did:** Pressed Merge on #915 and restarted the copy's server while it showed 'Settling 1 file'.
   - **Saw:** After the restart the card showed 'Settling 1 file' again, then 'Running all tests', and was merged about 23 seconds later.
     ![](issue-962-r4-after-restart.png)
   - **Verdict:** Proven
15. Another computer leaves a card that is being merged alone.
   - **Did:** Read and ran merge-job-stop.test.ts, 'another computer has the card: nothing is done on it here', and read how the card's claim is kept while a merge runs or waits.
   - **Mocked:** A stand-in says another computer holds the card.
   - **Saw:** No tests run and nothing is written on the card. The claim is kept while the merge is in line or running. The other computer's board shows no merging line; the plan's screen section asks for none.
   - **Verdict:** Proven
16. Resolve does the same on the spot without merging.
   - **Did:** Pressed Resolve on #914's clash box.
   - **Saw:** Main was brought in and the clash settled; the card stayed in Review as 'Ready to merge', saying 'Brought in the newest main; all tests pass on it.' Main was not changed by it.
   - **Verdict:** Proven
17. An agent has 'card merge <number>' with '--anyway', and Sprocket's merge does the same; something not proven is asked first.
   - **Did:** Ran 'card merge 903' in the demo; asked Sprocket to merge #903 and then #913; ran the tests of the Merge button and the command.
   - **Saw:** The command refused: '#903 has something not seen: ... Look at it yourself, then merge it anyway.' Sprocket merged #913 ('#913 is merged into main') and did not press on #903. The tests cover the refusal with and without 'anyway'.
     ![](issue-962-r4-sprocket-merge.png)
     ![](issue-962-r4-sprocket-unproven.png)
   - **Verdict:** Proven
18. A card that merges by itself at the end of its build takes the same path when main moved on.
   - **Did:** Read and ran merge-job-handoff.test.ts, 'main moved under a build that merges by itself: merged by a merge job', and its Stop and error cases.
   - **Saw:** The card is put in the merge line and ends in Done; stopped or failed, it goes to Review and is not built again.
   - **Verdict:** Proven
19. Cards sent back by an older Kobble still finish.
   - **Did:** Read and ran merge-step.test.ts, 'the owner's Merge with something open goes through the same steps, and counts as the yes'.
   - **Saw:** A card with the old merge ask in To do ends in Done, merged, with no new agent turn.
   - **Verdict:** Proven
20. The guides say an agent merges only on the owner's word, settling runs no full checks, and the decision and merging page are written.
   - **Did:** Read the factory and resolve-conflicts skills and the changed docs.
   - **Saw:** The factory guide says 'only on the owner's word for that card'; resolve-conflicts says to run only the tests near the files; decision 0962 and merging.md describe the merge.
   - **Verdict:** Proven
21. The merge lines and buttons read well at computer and phone width in English, Italian and German.
   - **Did:** Opened the board at 1280 and 390 pixels in the three languages with merge states put into the board's answer.
   - **Mocked:** The merge states were put into the board's answer to show all of them at once.
   - **Saw:** Lines, Stop, Resolve and Merge fit. In German at 1280 a line split a word; fixed so Stop wraps to its own line. German at 390 scrolls a little sideways with or without merge lines.
     ![](issue-962-r4-de-1280.png)
     ![](issue-962-r4-en-390.png)
     ![](issue-962-r4-it-1280.png)
     ![](issue-962-r4-de-390.png)
     ![](issue-962-r4-it-panel.png)
   - **Verdict:** Proven
22. A real pull request on GitHub is merged this way.
   - **Verdict:** Not proven: The copy has no GitHub account: the demo merges through its own code host on this computer.
   - **Look at:** Merge on a real card whose pull request clashes with main
   - **Try it:** On your next card that clashes with main, press Merge.
   - **Should see:** The card stays in Review, says where the merge is, then moves to Done and the pull request on GitHub is merged.
23. On a real project, a merge with a small clash takes only a few minutes beyond the tests.
   - **Verdict:** Not proven: Only tried on the demo, whose tests take almost no time and which installs no packages: settling took 10 to 35 seconds there.
   - **Look at:** How long a merge with a small clash takes
   - **Try it:** Note the time when you press Merge on a clashing card and when it reaches Done.
   - **Should see:** The time of the tests plus a few minutes.

## Feature check limited

Needs a real GitHub project: merging a real pull request there, and how long it takes on a real project, were not tried. To try it, press Merge on your next card that clashes with main and note how long it takes.

## Not checked

- Noticed: German at 390 pixels, the Factory page scrolls slightly sideways, with or without a merge line.
- Noticed: after a merge by Sprocket or the command, the board marks the next clash only at its next reading, and not while Bolt is off (as before this card).
- Noticed: the question box does not say to press Merge again after answering; the card's note does.
- Noticed: packages/dashboard and packages/server have no example settings file; please add one.

## Next step

Merging worked in the demo, but nobody has seen it merge a real GitHub pull request. Watch the first clashing card you merge; if it fails there, the card should stay in Review with a note.

<!-- software-factory:check {"promises":[{"promise":"Merge means merged: you press Merge once, main is brought in, a clash is settled, the tests run and it is merged, without the card going back to To do.","verdict":"proven","did":"In the demo, pressed Merge on demo card #915, which clashed with main, after answering its one question.","saw":"The card stayed in Review, showed 'Settling 1 file', 'Running all tests', 'Merging', then was in Done. Main's heading read '# Acme Tools (since 1990)'.","mocked":"The demo's 'This computer' code host stands in for GitHub; its cards were built by the demo's builder with the real AI.","screenshots":["factory/runs/issue-962-r4-settling.png","factory/runs/issue-962-r4-after-restart.png"]},{"promise":"A card whose branch already holds the newest main, with tests passed on it, is merged at once.","verdict":"proven","did":"After Resolve on #914, opened its panel and pressed Merge.","saw":"The card went from Review to Done in under a second, with no merge line."},{"promise":"Main moved on without a clash: it is brought in, all tests run once and it is merged, with no agent.","verdict":"proven","did":"Read and ran merge-job.test.ts, 'main moved without a clash: brought in, all tests once, merged, no agent'.","saw":"It asserts the steps sync, checks, merge, no agent prompt, one test run, and that the tested code is what main holds afterwards."},{"promise":"A clash is settled by an agent keeping what both sides meant, and the card says in a line or two what it changed.","verdict":"proven","did":"Pressed Resolve on #914, whose heading change clashed with the newly merged heading; read the card afterwards.","saw":"The card said: 'I settled the README heading as \"# Acme garden shop (since 1990)\", keeping main's new shop name and this card's \" (since 1990)\"'."},{"promise":"A clash the agent cannot settle leaves the card in Review with one clear question, and nothing is merged.","verdict":"proven","did":"Pressed Merge on #915, whose heading contradicted main's; read the question box, then clicked answer A.","saw":"The board asked: 'should it be \"# Acme Tools\" (this card, #915) or \"# Acme garden shop\" (card #913, already on main)?' with two answers. Main was untouched, and after answering the card stayed in Review.","screenshots":["factory/runs/issue-962-r4-question.png"]},{"promise":"Red tests are fixed by the agent in one round; still red, the card stays in Review with a question and nothing is merged.","verdict":"proven","did":"Read and ran merge-job.test.ts, 'tests red once: fixed in one round, then merged' and 'tests red twice: Review with one question, nothing merged'.","saw":"Once red: steps sync, checks, fix-checks, checks, merge and Done. Twice red: the card stays in Review saying the tests are still red after one round, and main is unchanged."},{"promise":"Nothing else runs again: no check whether main fixed it, no Build and no Try it, and exactly the code that passed all tests is merged.","verdict":"proven","did":"Ran merge-job.test.ts and read the demo's records of the merge runs of #914 and #915.","saw":"The tests assert only sync, settle, tests and merge steps and that main's code equals the tested code. The demo's merge runs listed only sync, resolve-conflicts and checks steps."},{"promise":"If main moves on during the tests, it starts again from there, three times at most, then says so.","verdict":"proven","did":"Read and ran merge-job.test.ts, 'main moving during the tests: it starts again from there, three times at most'.","saw":"One move: two test runs and merged. Always moving: four test runs, then Review saying 'Main moved on' happened 4 times."},{"promise":"It does not wait: it merges with every place taken, with Bolt switched off and while Kobble waits to restart, and a restart waits for it.","verdict":"proven","did":"Read and ran merge-job.test.ts, 'with the builder off, waiting to restart and no free place, the merge runs'.","saw":"It asserts the board counts as busy while merging (so a restart waits), the card ends in Done, and the board is free afterwards."},{"promise":"One merge at a time: others pressed meanwhile say 'Merges after #N', and three pressed at once all merge one after the other.","verdict":"proven","did":"Pressed Resolve on #914 and then Merge on #915; ran merge-job.test.ts, 'three merges pressed at once'.","saw":"#915 showed 'Merges after #914' for about 11 seconds, then started. The test merges all three in turn with the last tested code on main. 'Fixing the tests' was seen only with a state put into the page.","doubts":[8],"screenshots":["factory/runs/issue-962-r4-queue.png"]},{"promise":"The card stays in Review and says where it is as it happens: Bringing in main, Settling files, Running all tests, Merging, then it is in Done.","verdict":"proven","did":"Watched the cards on the Factory page during real merges of #914 and #915, without reloading.","saw":"The lines changed on their own: 'Settling 1 file', 'Merges after #914', 'Running all tests', 'Bringing in main', 'Merging', then Done. The demo's tests take almost no time, so the test line lasted about a second.","doubts":[2],"screenshots":["factory/runs/issue-962-r4-queue.png","factory/runs/issue-962-r4-settling.png"]},{"promise":"It can be stopped until the merge itself.","verdict":"proven","did":"Pressed Stop on #915 while it showed 'Settling 1 file'; ran merge-job-stop.test.ts for Stop while settling, testing, fixing and merging.","saw":"The line was gone after 1.4 seconds, the card stayed in Review saying 'Stopped, as you asked: nothing was merged', and main was unchanged. The tests show a stop during a test run merges nothing, and Stop is refused while merging.","doubts":[5,9],"screenshots":["factory/runs/issue-962-r4-stopped.png"]},{"promise":"What was settled before a Stop is kept.","verdict":"proven","did":"Ran a short throwaway test: stopped a merge during its tests, after the clash was settled, then merged again.","saw":"The second Merge needed no new agent turn and merged. A clash stopped while still being settled is redone, as only finished work is kept.","mocked":"A stand-in agent and code host, as in the card's own merge tests.","doubts":[4]},{"promise":"A merge carries on after a restart.","verdict":"proven","did":"Pressed Merge on #915 and restarted the copy's server while it showed 'Settling 1 file'.","saw":"After the restart the card showed 'Settling 1 file' again, then 'Running all tests', and was merged about 23 seconds later.","screenshots":["factory/runs/issue-962-r4-after-restart.png"]},{"promise":"Another computer leaves a card that is being merged alone.","verdict":"proven","did":"Read and ran merge-job-stop.test.ts, 'another computer has the card: nothing is done on it here', and read how the card's claim is kept while a merge runs or waits.","saw":"No tests run and nothing is written on the card. The claim is kept while the merge is in line or running. The other computer's board shows no merging line; the plan's screen section asks for none.","mocked":"A stand-in says another computer holds the card.","doubts":[6]},{"promise":"Resolve does the same on the spot without merging.","verdict":"proven","did":"Pressed Resolve on #914's clash box.","saw":"Main was brought in and the clash settled; the card stayed in Review as 'Ready to merge', saying 'Brought in the newest main; all tests pass on it.' Main was not changed by it."},{"promise":"An agent has 'card merge \u003cnumber\u003e' with '--anyway', and Sprocket's merge does the same; something not proven is asked first.","verdict":"proven","did":"Ran 'card merge 903' in the demo; asked Sprocket to merge #903 and then #913; ran the tests of the Merge button and the command.","saw":"The command refused: '#903 has something not seen: ... Look at it yourself, then merge it anyway.' Sprocket merged #913 ('#913 is merged into main') and did not press on #903. The tests cover the refusal with and without 'anyway'.","screenshots":["factory/runs/issue-962-r4-sprocket-merge.png","factory/runs/issue-962-r4-sprocket-unproven.png"]},{"promise":"A card that merges by itself at the end of its build takes the same path when main moved on.","verdict":"proven","did":"Read and ran merge-job-handoff.test.ts, 'main moved under a build that merges by itself: merged by a merge job', and its Stop and error cases.","saw":"The card is put in the merge line and ends in Done; stopped or failed, it goes to Review and is not built again."},{"promise":"Cards sent back by an older Kobble still finish.","verdict":"proven","did":"Read and ran merge-step.test.ts, 'the owner's Merge with something open goes through the same steps, and counts as the yes'.","saw":"A card with the old merge ask in To do ends in Done, merged, with no new agent turn."},{"promise":"The guides say an agent merges only on the owner's word, settling runs no full checks, and the decision and merging page are written.","verdict":"proven","did":"Read the factory and resolve-conflicts skills and the changed docs.","saw":"The factory guide says 'only on the owner's word for that card'; resolve-conflicts says to run only the tests near the files; decision 0962 and merging.md describe the merge."},{"promise":"The merge lines and buttons read well at computer and phone width in English, Italian and German.","verdict":"proven","did":"Opened the board at 1280 and 390 pixels in the three languages with merge states put into the board's answer.","saw":"Lines, Stop, Resolve and Merge fit. In German at 1280 a line split a word; fixed so Stop wraps to its own line. German at 390 scrolls a little sideways with or without merge lines.","mocked":"The merge states were put into the board's answer to show all of them at once.","screenshots":["factory/runs/issue-962-r4-de-1280.png","factory/runs/issue-962-r4-en-390.png","factory/runs/issue-962-r4-it-1280.png","factory/runs/issue-962-r4-de-390.png","factory/runs/issue-962-r4-it-panel.png"]},{"promise":"A real pull request on GitHub is merged this way.","verdict":"not-proven","why":"The copy has no GitHub account: the demo merges through its own code host on this computer.","doubts":[1,7],"look_at":"Merge on a real card whose pull request clashes with main","try_it":"On your next card that clashes with main, press Merge.","should_see":"The card stays in Review, says where the merge is, then moves to Done and the pull request on GitHub is merged."},{"promise":"On a real project, a merge with a small clash takes only a few minutes beyond the tests.","verdict":"not-proven","why":"Only tried on the demo, whose tests take almost no time and which installs no packages: settling took 10 to 35 seconds there.","doubts":[3,10],"look_at":"How long a merge with a small clash takes","try_it":"Note the time when you press Merge on a clashing card and when it reaches Done.","should_see":"The time of the tests plus a few minutes."}],"limited":"Needs a real GitHub project: merging a real pull request there, and how long it takes on a real project, were not tried. To try it, press Merge on your next card that clashes with main and note how long it takes.","not_checked":["Noticed: German at 390 pixels, the Factory page scrolls slightly sideways, with or without a merge line.","Noticed: after a merge by Sprocket or the command, the board marks the next clash only at its next reading, and not while Bolt is off (as before this card).","Noticed: the question box does not say to press Merge again after answering; the card's note does.","Noticed: packages/dashboard and packages/server have no example settings file; please add one."],"next_step":{"answer":"safe","say":"Merging worked in the demo, but nobody has seen it merge a real GitHub pull request. Watch the first clashing card you merge; if it fails there, the card should stay in Review with a note."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
