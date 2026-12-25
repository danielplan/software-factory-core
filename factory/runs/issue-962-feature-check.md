# Feature check of card #962

<!-- prettier-ignore-start -->

Merge now does the whole job on the spot. It brings in main, has an agent settle a clash, runs all tests and merges, while the card stays in Review and says where it is. Stop works until the merge itself, Resolve does the same without merging, merges go one at a time, and a merge carries on after a restart. `card merge <number>` and Sprocket do the same, and ask first about anything not proven. The decision is written down as 0962.

Checked again after the latest main came in, which changed how main is brought in (the list of decisions is now written again from the records, #992). The merge tests pass, and a real merge with a clash in the demo, with the real AI, went through. Other promises keep their verdicts from the earlier check. In the demo project this made cards #913 and #914 (both merged) and moved #48 and #49 to Backlog; the builder is switched off again.

## Proof

Not proven: promises 22, 23.

1. Merge means merged: you press Merge once, main is brought in, a clash is settled, the tests run and it is merged, without the card going back to To do.
   - **Did:** In the demo, merged card #913, then pressed Merge once on #914, which clashed with it in the README heading and the list of decisions.
   - **Mocked:** The demo's 'This computer' code host stands in for GitHub; its cards were built by the demo's builder with the real AI.
   - **Saw:** The card stayed in Review, showed 'Bringing in main', 'Settling 1 file', 'Running all tests', and was in Done after 39 seconds. Main's heading read '# Acme, an example shop (since 1990)' and its list held decisions 0913 and 0914.
     ![](issue-962-r5-settling.png)
   - **Verdict:** Proven
2. A card whose branch already holds the newest main, with tests passed on it, is merged at once.
   - **Did:** Pressed Merge on demo card #913 while main had not moved.
   - **Saw:** The card was in Done within seconds and main held its change.
   - **Verdict:** Proven
3. Main moved on without a clash: it is brought in, all tests run once and it is merged, with no agent.
   - **Did:** Ran merge-job.test.ts again, 'main moved without a clash: brought in, all tests once, merged, no agent'.
   - **Saw:** It passes: the steps are sync, checks and merge, with no agent prompt, one test run, and main holds the tested code.
   - **Verdict:** Proven
4. A clash is settled by an agent keeping what both sides meant, and the card says in a line or two what it changed.
   - **Did:** Read card #914 and main after its merge.
   - **Saw:** The card said: 'I merged main and kept both changes: the README heading now reads "# Acme, an example shop (since 1990)", which differs from the card's exact wording because of the year from #913.' The list of decisions was settled without the agent.
   - **Verdict:** Proven
5. A clash the agent cannot settle leaves the card in Review with one clear question, and nothing is merged.
   - **Did:** In the earlier check, pressed Merge on a demo card whose heading contradicted main's and answered the question; ran merge-job.test.ts again now.
   - **Saw:** The board asked which of the two headings it should be, main was untouched, and the card stayed in Review. The tests still pass.
     ![](issue-962-r4-question.png)
   - **Verdict:** Proven
6. Red tests are fixed by the agent in one round; still red, the card stays in Review with a question and nothing is merged.
   - **Did:** Ran merge-job.test.ts again, 'tests red once' and 'tests red twice'.
   - **Saw:** Once red: one fix round, then merged. Twice red: the card stays in Review saying the tests are still red, and main is unchanged.
   - **Verdict:** Proven
7. Nothing else runs again: no check whether main fixed it, no Build and no Try it, and exactly the code that passed all tests is merged.
   - **Did:** Watched the real merge of #914 and ran merge-job.test.ts again.
   - **Saw:** The card showed only bringing in, settling and testing before Done; the tests assert no other steps and that main holds the tested code.
   - **Verdict:** Proven
8. If main moves on during the tests, it starts again from there, three times at most, then says so.
   - **Did:** Ran merge-job.test.ts again, 'main moving during the tests'.
   - **Saw:** One move: two test runs and merged. Always moving: it stops after the limit and says main moved on.
   - **Verdict:** Proven
9. It does not wait: it merges with every place taken, with Bolt switched off and while Kobble waits to restart, and a restart waits for it.
   - **Did:** Merged #913 and #914 in the demo with Bolt switched off; ran merge-job.test.ts again, 'with the builder off, waiting to restart and no free place, the merge runs'.
   - **Saw:** Both merged with Bolt off. The test shows the board counts as busy while merging and the card ends in Done.
   - **Verdict:** Proven
10. One merge at a time: others pressed meanwhile say 'Merges after #N', and three pressed at once all merge one after the other.
   - **Did:** In the earlier check, pressed Resolve on one demo card and Merge on another; ran merge-job.test.ts again, 'three merges pressed at once'.
   - **Saw:** The second showed 'Merges after #914' until the first ended. The test merges all three in turn. 'Fixing the tests' was seen only with a state put into the page.
     ![](issue-962-r4-queue.png)
   - **Verdict:** Proven
11. The card stays in Review and says where it is as it happens: Bringing in main, Settling files, Running all tests, Merging, then it is in Done.
   - **Did:** Watched card #914 on the Factory page during its real merge, without reloading.
   - **Saw:** The line changed on its own: 'Bringing in main', 'Settling 1 file', 'Running all tests', then Done. 'Merging' was seen in the earlier check.
     ![](issue-962-r5-settling.png)
   - **Verdict:** Proven
12. It can be stopped until the merge itself.
   - **Did:** In the earlier check, pressed Stop while a card showed 'Settling 1 file'; ran merge-job-stop.test.ts again for Stop at each step.
   - **Saw:** The line was gone in about a second, the card said nothing was merged and main was unchanged. A stop during a test run merges nothing, and Stop is refused while merging.
     ![](issue-962-r4-stopped.png)
   - **Verdict:** Proven
13. What was settled before a Stop is kept.
   - **Did:** In the earlier check, a throwaway test stopped a merge during its tests, after the clash was settled, then merged again.
   - **Mocked:** A stand-in agent and code host.
   - **Saw:** The second Merge needed no new agent turn and merged. A clash stopped while still being settled is redone.
   - **Verdict:** Proven
14. A merge carries on after a restart.
   - **Did:** In the earlier check, restarted the copy's server while a card showed 'Settling 1 file'; ran merge-job-stop.test.ts again.
   - **Saw:** The card showed its step again after the restart and was merged.
     ![](issue-962-r4-after-restart.png)
   - **Verdict:** Proven
15. Another computer leaves a card that is being merged alone.
   - **Did:** Ran merge-job-stop.test.ts again, 'another computer has the card: nothing is done on it here'.
   - **Mocked:** A stand-in says another computer holds the card.
   - **Saw:** No tests run and nothing is written on the card. Its board shows no merging line; the plan's screen section asks for none.
   - **Verdict:** Proven
16. Resolve does the same on the spot without merging.
   - **Did:** In the earlier check, pressed Resolve on a demo card's clash box; ran the merge tests again.
   - **Saw:** Main was brought in and the clash settled, the card stayed in Review as ready to merge, and main was not changed.
   - **Verdict:** Proven
17. An agent has 'card merge <number>' with '--anyway', and Sprocket's merge does the same; something not proven is asked first.
   - **Did:** In the earlier check, ran the command and asked Sprocket in the demo; ran card-merge-command.test.ts and merge-button.test.ts again.
   - **Saw:** A card with something not seen was refused without 'anyway'; a proven one was merged. The tests pass.
     ![](issue-962-r4-sprocket-merge.png)
     ![](issue-962-r4-sprocket-unproven.png)
   - **Verdict:** Proven
18. A card that merges by itself at the end of its build takes the same path when main moved on.
   - **Did:** Ran merge-job-handoff.test.ts again.
   - **Saw:** The card is put in the merge line and ends in Done; stopped or failed, it goes to Review and is not built again.
   - **Verdict:** Proven
19. Cards sent back by an older Kobble still finish.
   - **Did:** Ran merge-step.test.ts again.
   - **Saw:** A card with the old merge ask in To do ends in Done, merged, with no new agent turn.
   - **Verdict:** Proven
20. The guides say an agent merges only on the owner's word, settling runs no full checks, and the decision and merging page are written.
   - **Did:** Read the changes main brought to the guides and ran the knowledge base checks.
   - **Saw:** The settling guide still says to run only the tests near the files; the decision is now 0962, no page still names its old number, and the checks pass.
   - **Verdict:** Proven
21. The merge lines and buttons read well at computer and phone width in English, Italian and German.
   - **Did:** In the earlier check, opened the board at 1280 and 390 pixels in the three languages; the page has not changed since.
   - **Mocked:** The merge states were put into the board's answer to show all of them at once.
   - **Saw:** Lines, Stop, Resolve and Merge fit. German at 390 scrolls a little sideways with or without merge lines.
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
   - **Verdict:** Not proven: Only tried on the demo, whose tests take almost no time and which installs no packages: the merge with a clash took 39 seconds there.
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

<!-- software-factory:check {"promises":[{"promise":"Merge means merged: you press Merge once, main is brought in, a clash is settled, the tests run and it is merged, without the card going back to To do.","verdict":"proven","did":"In the demo, merged card #913, then pressed Merge once on #914, which clashed with it in the README heading and the list of decisions.","saw":"The card stayed in Review, showed 'Bringing in main', 'Settling 1 file', 'Running all tests', and was in Done after 39 seconds. Main's heading read '# Acme, an example shop (since 1990)' and its list held decisions 0913 and 0914.","mocked":"The demo's 'This computer' code host stands in for GitHub; its cards were built by the demo's builder with the real AI.","screenshots":["factory/runs/issue-962-r5-settling.png"]},{"promise":"A card whose branch already holds the newest main, with tests passed on it, is merged at once.","verdict":"proven","did":"Pressed Merge on demo card #913 while main had not moved.","saw":"The card was in Done within seconds and main held its change."},{"promise":"Main moved on without a clash: it is brought in, all tests run once and it is merged, with no agent.","verdict":"proven","did":"Ran merge-job.test.ts again, 'main moved without a clash: brought in, all tests once, merged, no agent'.","saw":"It passes: the steps are sync, checks and merge, with no agent prompt, one test run, and main holds the tested code."},{"promise":"A clash is settled by an agent keeping what both sides meant, and the card says in a line or two what it changed.","verdict":"proven","did":"Read card #914 and main after its merge.","saw":"The card said: 'I merged main and kept both changes: the README heading now reads \"# Acme, an example shop (since 1990)\", which differs from the card's exact wording because of the year from #913.' The list of decisions was settled without the agent."},{"promise":"A clash the agent cannot settle leaves the card in Review with one clear question, and nothing is merged.","verdict":"proven","did":"In the earlier check, pressed Merge on a demo card whose heading contradicted main's and answered the question; ran merge-job.test.ts again now.","saw":"The board asked which of the two headings it should be, main was untouched, and the card stayed in Review. The tests still pass.","screenshots":["factory/runs/issue-962-r4-question.png"]},{"promise":"Red tests are fixed by the agent in one round; still red, the card stays in Review with a question and nothing is merged.","verdict":"proven","did":"Ran merge-job.test.ts again, 'tests red once' and 'tests red twice'.","saw":"Once red: one fix round, then merged. Twice red: the card stays in Review saying the tests are still red, and main is unchanged."},{"promise":"Nothing else runs again: no check whether main fixed it, no Build and no Try it, and exactly the code that passed all tests is merged.","verdict":"proven","did":"Watched the real merge of #914 and ran merge-job.test.ts again.","saw":"The card showed only bringing in, settling and testing before Done; the tests assert no other steps and that main holds the tested code."},{"promise":"If main moves on during the tests, it starts again from there, three times at most, then says so.","verdict":"proven","did":"Ran merge-job.test.ts again, 'main moving during the tests'.","saw":"One move: two test runs and merged. Always moving: it stops after the limit and says main moved on."},{"promise":"It does not wait: it merges with every place taken, with Bolt switched off and while Kobble waits to restart, and a restart waits for it.","verdict":"proven","did":"Merged #913 and #914 in the demo with Bolt switched off; ran merge-job.test.ts again, 'with the builder off, waiting to restart and no free place, the merge runs'.","saw":"Both merged with Bolt off. The test shows the board counts as busy while merging and the card ends in Done."},{"promise":"One merge at a time: others pressed meanwhile say 'Merges after #N', and three pressed at once all merge one after the other.","verdict":"proven","did":"In the earlier check, pressed Resolve on one demo card and Merge on another; ran merge-job.test.ts again, 'three merges pressed at once'.","saw":"The second showed 'Merges after #914' until the first ended. The test merges all three in turn. 'Fixing the tests' was seen only with a state put into the page.","doubts":[8],"screenshots":["factory/runs/issue-962-r4-queue.png"]},{"promise":"The card stays in Review and says where it is as it happens: Bringing in main, Settling files, Running all tests, Merging, then it is in Done.","verdict":"proven","did":"Watched card #914 on the Factory page during its real merge, without reloading.","saw":"The line changed on its own: 'Bringing in main', 'Settling 1 file', 'Running all tests', then Done. 'Merging' was seen in the earlier check.","doubts":[2],"screenshots":["factory/runs/issue-962-r5-settling.png"]},{"promise":"It can be stopped until the merge itself.","verdict":"proven","did":"In the earlier check, pressed Stop while a card showed 'Settling 1 file'; ran merge-job-stop.test.ts again for Stop at each step.","saw":"The line was gone in about a second, the card said nothing was merged and main was unchanged. A stop during a test run merges nothing, and Stop is refused while merging.","doubts":[5,9],"screenshots":["factory/runs/issue-962-r4-stopped.png"]},{"promise":"What was settled before a Stop is kept.","verdict":"proven","did":"In the earlier check, a throwaway test stopped a merge during its tests, after the clash was settled, then merged again.","saw":"The second Merge needed no new agent turn and merged. A clash stopped while still being settled is redone.","mocked":"A stand-in agent and code host.","doubts":[4]},{"promise":"A merge carries on after a restart.","verdict":"proven","did":"In the earlier check, restarted the copy's server while a card showed 'Settling 1 file'; ran merge-job-stop.test.ts again.","saw":"The card showed its step again after the restart and was merged.","screenshots":["factory/runs/issue-962-r4-after-restart.png"]},{"promise":"Another computer leaves a card that is being merged alone.","verdict":"proven","did":"Ran merge-job-stop.test.ts again, 'another computer has the card: nothing is done on it here'.","saw":"No tests run and nothing is written on the card. Its board shows no merging line; the plan's screen section asks for none.","mocked":"A stand-in says another computer holds the card.","doubts":[6]},{"promise":"Resolve does the same on the spot without merging.","verdict":"proven","did":"In the earlier check, pressed Resolve on a demo card's clash box; ran the merge tests again.","saw":"Main was brought in and the clash settled, the card stayed in Review as ready to merge, and main was not changed."},{"promise":"An agent has 'card merge \u003cnumber\u003e' with '--anyway', and Sprocket's merge does the same; something not proven is asked first.","verdict":"proven","did":"In the earlier check, ran the command and asked Sprocket in the demo; ran card-merge-command.test.ts and merge-button.test.ts again.","saw":"A card with something not seen was refused without 'anyway'; a proven one was merged. The tests pass.","screenshots":["factory/runs/issue-962-r4-sprocket-merge.png","factory/runs/issue-962-r4-sprocket-unproven.png"]},{"promise":"A card that merges by itself at the end of its build takes the same path when main moved on.","verdict":"proven","did":"Ran merge-job-handoff.test.ts again.","saw":"The card is put in the merge line and ends in Done; stopped or failed, it goes to Review and is not built again."},{"promise":"Cards sent back by an older Kobble still finish.","verdict":"proven","did":"Ran merge-step.test.ts again.","saw":"A card with the old merge ask in To do ends in Done, merged, with no new agent turn."},{"promise":"The guides say an agent merges only on the owner's word, settling runs no full checks, and the decision and merging page are written.","verdict":"proven","did":"Read the changes main brought to the guides and ran the knowledge base checks.","saw":"The settling guide still says to run only the tests near the files; the decision is now 0962, no page still names its old number, and the checks pass."},{"promise":"The merge lines and buttons read well at computer and phone width in English, Italian and German.","verdict":"proven","did":"In the earlier check, opened the board at 1280 and 390 pixels in the three languages; the page has not changed since.","saw":"Lines, Stop, Resolve and Merge fit. German at 390 scrolls a little sideways with or without merge lines.","mocked":"The merge states were put into the board's answer to show all of them at once.","screenshots":["factory/runs/issue-962-r4-de-1280.png","factory/runs/issue-962-r4-en-390.png","factory/runs/issue-962-r4-it-1280.png","factory/runs/issue-962-r4-de-390.png","factory/runs/issue-962-r4-it-panel.png"]},{"promise":"A real pull request on GitHub is merged this way.","verdict":"not-proven","why":"The copy has no GitHub account: the demo merges through its own code host on this computer.","doubts":[1,7],"look_at":"Merge on a real card whose pull request clashes with main","try_it":"On your next card that clashes with main, press Merge.","should_see":"The card stays in Review, says where the merge is, then moves to Done and the pull request on GitHub is merged."},{"promise":"On a real project, a merge with a small clash takes only a few minutes beyond the tests.","verdict":"not-proven","why":"Only tried on the demo, whose tests take almost no time and which installs no packages: the merge with a clash took 39 seconds there.","doubts":[3,10],"look_at":"How long a merge with a small clash takes","try_it":"Note the time when you press Merge on a clashing card and when it reaches Done.","should_see":"The time of the tests plus a few minutes."}],"limited":"Needs a real GitHub project: merging a real pull request there, and how long it takes on a real project, were not tried. To try it, press Merge on your next card that clashes with main and note how long it takes.","not_checked":["Noticed: German at 390 pixels, the Factory page scrolls slightly sideways, with or without a merge line.","Noticed: after a merge by Sprocket or the command, the board marks the next clash only at its next reading, and not while Bolt is off (as before this card).","Noticed: the question box does not say to press Merge again after answering; the card's note does.","Noticed: packages/dashboard and packages/server have no example settings file; please add one."],"next_step":{"answer":"safe","say":"Merging worked in the demo, but nobody has seen it merge a real GitHub pull request. Watch the first clashing card you merge; if it fails there, the card should stay in Review with a note."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
