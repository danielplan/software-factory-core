# Feature check of card #1041

<!-- prettier-ignore-start -->

Try it's word now decides whether a card merges. "Works" is merged, also with lines still open. "Needs you" waits in Review with one sentence saying what to decide, and "Broken" is not merged by itself. Cards in Review and Done show the word, and the person's Merge asks first only for "Needs you" and "Broken". The demo gained failures on command and a real GitHub case.

The feature holds up in the demo with the real AI. Three parts could not be tried: the real GitHub case, Codex and the ten past cards.

Fixed while checking:
- A card merged without having been tried on this computer lost "Works" in Done.
- Settings, AI models still said a card merges "only when everything is proven".

In the demo project I made cards #916, #917–#922 and #923–#926, switched the builder and Auto-merge on for the check, and left both off.

**Noticed**
- A card whose files are in no product, with main moving while it was built, stopped with "Main moved on" 4 times within seconds and waited.
- A card in To do waiting for disk room shows no reason on the board and has no Carry on now, and the card behind it waited too.
- One merge test ("two cards check at the same time") failed once and then passed, while the demo's builder was running.

## Proof

Not proven: promises 16, 17, 18.

1. A card that works is merged by itself, also with lines still open.
   - **Did:** Switched Auto-merge and the builder on and gave the builder a small card (#920) with one point it could not see.
   - **Mocked:** The demo's code host and git are a folder on this computer, not GitHub.
   - **Saw:** It went through Build and Try it with the real AI and merged by itself into Done, marked "Works, 1 not tried".
     ![](issue-1041-try-live-merged.png)
   - **Verdict:** Proven
2. A broken card is not merged by itself and goes back to Build.
   - **Did:** Ran merge-word.test.ts and merge-step.test.ts, and looked at the broken cards #905 and #919 on the board.
   - **Saw:** The test 'Try it finding it broken goes back to Build twice, then stops: never merged' passed. On screen the cards say "Broken" and stayed in Review with Auto-merge on.
   - **Verdict:** Proven
3. A card that needs you waits in Review with one sentence saying what to decide or look at.
   - **Did:** Opened #900, #901 and #918 on the board and in their panels.
   - **Mocked:** The words on these made-up cards were written into the demo's board.
   - **Saw:** Each says "Needs you" with its sentence, for example "Decide whether island parcels may take longer than two days."
     ![](issue-1041-try-review-column.png)
   - **Verdict:** Proven
4. The word is right for the three made-up cards: deleting customers' data needs you, a main thing that can't be tried needs you, a planted fault is broken.
   - **Did:** Ran npm run eval:agents with the three word cases, once each, on the real Claude.
   - **Saw:** All three passed: needs you ("Decide whether one press may delete customers and their order history for good…"), needs you ("…check that the customer's mail arrives: no mail could be seen here…"), and broken.
   - **Verdict:** Proven
5. A merged card says "Works, 2 not tried", and a click shows the lines with why.
   - **Did:** Opened the Done cards #899 and #920 and clicked an open line.
   - **Saw:** The panel shows "Works, 2 not tried" (#899) and "Works, 1 not tried" (#920), and the clicked line shows why it was not seen.
     ![](issue-1041-try-done-why.png)
   - **Verdict:** Proven
6. With Auto-merge off, every card waits in Review.
   - **Did:** Switched Auto-merge off and gave the builder a card (#922).
   - **Saw:** It waited in Review: "Works, all 1 tried. Auto-merge is off, so it waits for you."
   - **Verdict:** Proven
7. A person can always merge; Merge asks first only for "Needs you" and "Broken".
   - **Did:** Pressed Merge on #919 (broken) and cancelled, on #918 (needs you) and chose Merge anyway, and on the working cards #916 and #926.
   - **Saw:** #919 asked "Try it says it is broken. Merge anyway?". #918 asked "Try it says this needs you. Merge anyway?" and was then merged. The working cards merged without a question.
     ![](issue-1041-try-panel-needs-ask.png)
   - **Verdict:** Proven
8. All tests must pass before a merge.
   - **Did:** Read and ran merge-step.test.ts and four-steps.test.ts.
   - **Saw:** The tests 'red tests: Try it does not start before they are green' and 'main moved: a merge job brings it in, fixes what is red and merges' passed. They assert that nothing merges before the tests are green.
   - **Verdict:** Proven
9. A card with no page, or with nothing ticked, waits in Review whatever the word is.
   - **Did:** Read and ran merge-word.test.ts.
   - **Saw:** 'works, nothing ticked: Review' and 'works, no lines at all: Review' passed, as did the needs-you cases for both.
   - **Verdict:** Proven
10. Cards already waiting in Review stay there; nothing is merged after the fact.
   - **Did:** Switched Auto-merge and the builder on while made-up cards that work (#902, #904) waited in Review; ran merge-word.test.ts.
   - **Saw:** Both cards stayed in Review. The test 'a card that waits in Review already stays there' passed.
   - **Verdict:** Proven
11. The same holds for bugs that came from Signals.
   - **Did:** Looked at the auto-fix bug cards #899 to #901 and read proven-step.ts.
   - **Saw:** They show the same words as other cards (#899 "Works, 2 not tried"). The merge rule does not look at the kind of card.
   - **Verdict:** Proven
12. When Try it looks again after a person's Merge, only the word counts.
   - **Did:** Read and ran four-steps.test.ts.
   - **Saw:** 'after the owner's Merge, Try it finds something newly open and still says works: merged' and '…says it needs a person: Review' passed.
   - **Verdict:** Proven
13. The words on the card, in Review and in Done, read right in English, Italian and German at computer and phone width.
   - **Did:** Opened the board in German, Italian and English at 390 wide, and in German and Italian at 1400, and opened a "Needs you" card on the phone.
   - **Saw:** For example "Funktioniert, 1 nicht ausprobiert", "Serve una persona" and "Works, 1 not tried". No sideways scrolling and nothing cut off. The Settings help was wrong; it is fixed and was seen again.
     ![](issue-1041-try-settings.png)
   - **Verdict:** Proven
14. The tester is told that an open line doesn't stop the card, a decision record replaces the part about ticks, and the docs follow.
   - **Did:** Read the change to try-it/SKILL.md, decision 1041 and the docs pages, and ran the docs check.
   - **Saw:** The sentence is there, decision 0990 is marked partly superseded by 1041, and the docs check passed. The real AI left lines open and still ended with works.
   - **Verdict:** Proven
15. Each failure on command can be set up and ended.
   - **Did:** Ran demo:case for full disk, no internet, a failing step and an interrupted card with the builder on, then ended each.
   - **Mocked:** The failures are the demo's pretended ones, which is what the card adds.
   - **Saw:** The full disk made the card wait and say why. With no internet the card showed "Claude could not…". The failing step was tried again twice, then the card went to Stuck for a person. The interrupted card was carried on and then taken away.
     ![](issue-1041-try-failing-asks.png)
   - **Verdict:** Proven
16. The real GitHub case connects the demo to the one named project, clears away only what it made, and refuses every other.
   - **Verdict:** Not proven: This computer names no GitHub project for it. Only the refusal without one was seen, and the tests use a pretend GitHub.
   - **Look at:** The demo connected to a real, empty GitHub project
   - **Try it:** Name a private, empty project in this computer's settings file, run npm run demo:case -- real-github, then npm run demo:case -- end.
   - **Should see:** The demo's cards appear in that project, and after ending only what the run made is gone.
17. Codex stays untried and stops nothing.
   - **Verdict:** Not proven: Codex is not installed on this computer, so nothing was tried with it.
   - **Look at:** A card's word when Codex builds it
   - **Try it:** Install Codex, choose it under Settings, AI models, and give the builder a small card.
   - **Should see:** The card ends with a word and merges or waits the same way.
18. For the last ten cards that reached Review, the word is right: needs you for the real decision, works where only side points were open, and none it calls works had a fault found later.
   - **Verdict:** Not proven: I did not run the ten past cards again. The builder judged them from their reports and changed files, without trying the product, and nobody checked for faults found later.
   - **Look at:** The next few cards that merge by themselves
   - **Try it:** After merging, use what each of those cards changed once.
   - **Should see:** Nothing is broken in what was merged without a person.

## Feature check limited

No real GitHub project is named on this computer, Codex is not installed, and the ten past cards were not run again.

## Next step

The new merge rule worked in the demo with the real AI. Not tried: a real GitHub project, Codex, and how right the word was for past cards, so look at the first few cards that merge by themselves.

<!-- software-factory:check {"promises":[{"promise":"A card that works is merged by itself, also with lines still open.","verdict":"proven","did":"Switched Auto-merge and the builder on and gave the builder a small card (#920) with one point it could not see.","saw":"It went through Build and Try it with the real AI and merged by itself into Done, marked \"Works, 1 not tried\".","mocked":"The demo's code host and git are a folder on this computer, not GitHub.","doubts":[6],"screenshots":["factory/runs/issue-1041-try-live-merged.png"]},{"promise":"A broken card is not merged by itself and goes back to Build.","verdict":"proven","did":"Ran merge-word.test.ts and merge-step.test.ts, and looked at the broken cards #905 and #919 on the board.","saw":"The test 'Try it finding it broken goes back to Build twice, then stops: never merged' passed. On screen the cards say \"Broken\" and stayed in Review with Auto-merge on."},{"promise":"A card that needs you waits in Review with one sentence saying what to decide or look at.","verdict":"proven","did":"Opened #900, #901 and #918 on the board and in their panels.","saw":"Each says \"Needs you\" with its sentence, for example \"Decide whether island parcels may take longer than two days.\"","mocked":"The words on these made-up cards were written into the demo's board.","screenshots":["factory/runs/issue-1041-try-review-column.png"]},{"promise":"The word is right for the three made-up cards: deleting customers' data needs you, a main thing that can't be tried needs you, a planted fault is broken.","verdict":"proven","did":"Ran npm run eval:agents with the three word cases, once each, on the real Claude.","saw":"All three passed: needs you (\"Decide whether one press may delete customers and their order history for good…\"), needs you (\"…check that the customer's mail arrives: no mail could be seen here…\"), and broken."},{"promise":"A merged card says \"Works, 2 not tried\", and a click shows the lines with why.","verdict":"proven","did":"Opened the Done cards #899 and #920 and clicked an open line.","saw":"The panel shows \"Works, 2 not tried\" (#899) and \"Works, 1 not tried\" (#920), and the clicked line shows why it was not seen.","screenshots":["factory/runs/issue-1041-try-done-why.png"]},{"promise":"With Auto-merge off, every card waits in Review.","verdict":"proven","did":"Switched Auto-merge off and gave the builder a card (#922).","saw":"It waited in Review: \"Works, all 1 tried. Auto-merge is off, so it waits for you.\""},{"promise":"A person can always merge; Merge asks first only for \"Needs you\" and \"Broken\".","verdict":"proven","did":"Pressed Merge on #919 (broken) and cancelled, on #918 (needs you) and chose Merge anyway, and on the working cards #916 and #926.","saw":"#919 asked \"Try it says it is broken. Merge anyway?\". #918 asked \"Try it says this needs you. Merge anyway?\" and was then merged. The working cards merged without a question.","screenshots":["factory/runs/issue-1041-try-panel-needs-ask.png"]},{"promise":"All tests must pass before a merge.","verdict":"proven","did":"Read and ran merge-step.test.ts and four-steps.test.ts.","saw":"The tests 'red tests: Try it does not start before they are green' and 'main moved: a merge job brings it in, fixes what is red and merges' passed. They assert that nothing merges before the tests are green."},{"promise":"A card with no page, or with nothing ticked, waits in Review whatever the word is.","verdict":"proven","did":"Read and ran merge-word.test.ts.","saw":"'works, nothing ticked: Review' and 'works, no lines at all: Review' passed, as did the needs-you cases for both."},{"promise":"Cards already waiting in Review stay there; nothing is merged after the fact.","verdict":"proven","did":"Switched Auto-merge and the builder on while made-up cards that work (#902, #904) waited in Review; ran merge-word.test.ts.","saw":"Both cards stayed in Review. The test 'a card that waits in Review already stays there' passed."},{"promise":"The same holds for bugs that came from Signals.","verdict":"proven","did":"Looked at the auto-fix bug cards #899 to #901 and read proven-step.ts.","saw":"They show the same words as other cards (#899 \"Works, 2 not tried\"). The merge rule does not look at the kind of card."},{"promise":"When Try it looks again after a person's Merge, only the word counts.","verdict":"proven","did":"Read and ran four-steps.test.ts.","saw":"'after the owner's Merge, Try it finds something newly open and still says works: merged' and '…says it needs a person: Review' passed."},{"promise":"The words on the card, in Review and in Done, read right in English, Italian and German at computer and phone width.","verdict":"proven","did":"Opened the board in German, Italian and English at 390 wide, and in German and Italian at 1400, and opened a \"Needs you\" card on the phone.","saw":"For example \"Funktioniert, 1 nicht ausprobiert\", \"Serve una persona\" and \"Works, 1 not tried\". No sideways scrolling and nothing cut off. The Settings help was wrong; it is fixed and was seen again.","screenshots":["factory/runs/issue-1041-try-settings.png"]},{"promise":"The tester is told that an open line doesn't stop the card, a decision record replaces the part about ticks, and the docs follow.","verdict":"proven","did":"Read the change to try-it/SKILL.md, decision 1041 and the docs pages, and ran the docs check.","saw":"The sentence is there, decision 0990 is marked partly superseded by 1041, and the docs check passed. The real AI left lines open and still ended with works."},{"promise":"Each failure on command can be set up and ended.","verdict":"proven","did":"Ran demo:case for full disk, no internet, a failing step and an interrupted card with the builder on, then ended each.","saw":"The full disk made the card wait and say why. With no internet the card showed \"Claude could not…\". The failing step was tried again twice, then the card went to Stuck for a person. The interrupted card was carried on and then taken away.","mocked":"The failures are the demo's pretended ones, which is what the card adds.","doubts":[5],"screenshots":["factory/runs/issue-1041-try-failing-asks.png"]},{"promise":"The real GitHub case connects the demo to the one named project, clears away only what it made, and refuses every other.","verdict":"not-proven","why":"This computer names no GitHub project for it. Only the refusal without one was seen, and the tests use a pretend GitHub.","doubts":[1],"look_at":"The demo connected to a real, empty GitHub project","try_it":"Name a private, empty project in this computer's settings file, run npm run demo:case -- real-github, then npm run demo:case -- end.","should_see":"The demo's cards appear in that project, and after ending only what the run made is gone."},{"promise":"Codex stays untried and stops nothing.","verdict":"not-proven","why":"Codex is not installed on this computer, so nothing was tried with it.","doubts":[2],"look_at":"A card's word when Codex builds it","try_it":"Install Codex, choose it under Settings, AI models, and give the builder a small card.","should_see":"The card ends with a word and merges or waits the same way."},{"promise":"For the last ten cards that reached Review, the word is right: needs you for the real decision, works where only side points were open, and none it calls works had a fault found later.","verdict":"not-proven","why":"I did not run the ten past cards again. The builder judged them from their reports and changed files, without trying the product, and nobody checked for faults found later.","doubts":[3,4],"look_at":"The next few cards that merge by themselves","try_it":"After merging, use what each of those cards changed once.","should_see":"Nothing is broken in what was merged without a person."}],"limited":"No real GitHub project is named on this computer, Codex is not installed, and the ten past cards were not run again.","next_step":{"answer":"safe","say":"The new merge rule worked in the demo with the real AI. Not tried: a real GitHub project, Codex, and how right the word was for past cards, so look at the first few cards that merge by themselves."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
