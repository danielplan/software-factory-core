# Feature check of card #940

<!-- prettier-ignore-start -->

A card now goes through Build, All tests, Try it and Merge. Build ends with tidying up and writing down what it learned, all tests run before the card is tried, and code that already passed isn't tested again. A test that fails only once in a file the card didn't touch no longer stops the card. After your Merge or Resolve, Try it now looks again when the product changed. While checking I fixed one fault: when that second look asked for changes, the card didn't show them, offered no way to send them back, and Merge didn't ask first. In the demo project I made two server-only cards (shipping cost and express shipping, #913 and #914) and built and merged them with the real Claude.

## Proof

Not proven: promise 16.

1. A card goes Build, All tests, Try it, Merge; all tests run once and Try it once.
   - **Did:** Built two demo cards with the real Claude and followed them to Review and through Merge. Ran four-steps.test.ts 'a card straight through'.
   - **Mocked:** The demo's local board and git stand in for GitHub.
   - **Saw:** Each card ran take, sync, check-main, Build, All tests, Try it, pull request, Everything proven?, once each. The test passed.
   - **Verdict:** Proven
2. Build ends by tidying up and writing down what it learned, and runs only the tests near its change.
   - **Did:** Read what the demo cards' Build agents ran, and the line on screen.
   - **Saw:** No Refactor or Record learnings steps; the Build turn wrote the learnings and ran only the shipping test with node --test.
   - **Verdict:** Proven
3. With red tests, Try it doesn't start before they are green.
   - **Did:** Ran four-steps.test.ts 'red tests: Try it does not start before they are green'.
   - **Saw:** Passed: the order is tests, tests, then Try it.
   - **Verdict:** Proven
4. A product fix made by Try it runs all tests again but not Try it; writing only its run file runs neither.
   - **Did:** Ran four-steps.test.ts 'Try it fixes a word in the product' and 'Try it writes only in the runs folder'.
   - **Saw:** Both passed: tests run twice with Try it once, and once each.
   - **Verdict:** Proven
5. Main moved before the merge: all tests run again, Try it doesn't.
   - **Did:** Ran four-steps.test.ts 'main moved before the merge' and 'the owner's Merge, main merges cleanly'.
   - **Saw:** Both passed: a second tests run and no second Try it.
   - **Verdict:** Proven
6. Main clashed or the tests went red and the product was changed: all tests and Try it again, also after your Merge or Resolve.
   - **Did:** In the demo, merged the shipping card, then pressed Merge on the express card, which changed the same files. Ran the clash and red-test cases in four-steps.test.ts.
   - **Saw:** Resolve conflicts, All tests, Try it with the real Claude, then Review saying something was open that was not when Merge was pressed. The tests passed.
     ![](issue-940-check-merge-looked-again.png)
   - **Verdict:** Proven
7. Changes asked for by that second look show on the card, with a button to send them back.
   - **Did:** Put the factory's own note for this case on the demo card, opened it, pressed Merge and cancelled, then pressed Send back to the builder.
   - **Mocked:** The note came from the behaviour test, with the agent's answer made up.
   - **Saw:** 'Something is broken' with the change text; Merge asked 'Merge it anyway?'; Send back moved the card to To do with the fault.
     ![](issue-940-check-asks-changes.png)
   - **Verdict:** Proven
8. A server-only card: no browser is opened and every promise names its test.
   - **Did:** Read what the Try it agents of both demo cards did and reported.
   - **Saw:** No browser call; they ran the shipping tests and reported the card ready.
   - **Verdict:** Proven
9. For a bug, Try it says whether the cause was corrected or only covered up, and a cover-up goes back to Build.
   - **Did:** Gave a fresh agent with the new check skill a fix that only swallows the error. In the first check a real demo bug card was built and tried.
   - **Mocked:** A tiny made-up repository; a fresh agent stood in for the factory's Try it step.
   - **Saw:** The agent answered back: 'The bug is covered up, not corrected'.
   - **Verdict:** Proven
10. Try it stops at 15 minutes and the card waits in Review with what was not tried.
   - **Did:** Gave a fresh agent the new check skill, four promises and a clock that passed 15 minutes after the first. Opened a Review card with things not seen. Ran merge-step.test.ts 'a limited check'.
   - **Mocked:** A made-up clock and command-line product; the Review card is a made-up one. The limit is an instruction to the agent, not a timer.
   - **Saw:** It proved one, marked three 'Not tried: the 15 minutes had run out' and gave a limited check; the card shows what was not seen with Works and Doesn't work.
     ![](issue-940-check-limited-review.png)
   - **Verdict:** Proven
11. A test failing once in an untouched file lets the card go on with one Backlog card; failing twice is red.
   - **Did:** Ran unreliable.test.ts.
   - **Saw:** Passed: passes alone gives one card even the second time, fails again stays red, a changed file is red at once.
   - **Verdict:** Proven
12. A restart carries on without doing finished work again.
   - **Did:** Restarted the server while Try it was running on a demo card. Ran the restart cases in four-steps.test.ts.
   - **Saw:** Build was not repeated, All tests passed without running again, Try it was made again because it was cut off. The tests passed.
   - **Verdict:** Proven
13. A team's line that names Refactor still loads, and the upgrade takes the name out; leaving out the check works as before.
   - **Did:** Added such a line in the demo and opened it under How it builds. Ran upgrade-lines-steps.test.ts and builder-lines.test.ts.
   - **Saw:** The line 'Small change' loaded and drew; the upgrade step removes the names and says so in one line.
     ![](issue-940-check-team-line.png)
   - **Verdict:** Proven
14. Cards under way during the upgrade carry on at the matching step.
   - **Did:** Ran four-steps.test.ts 'a card stopped at the old feature check is tested before it is tried' and 'a card in Review from before 0.16.6'.
   - **Saw:** Both passed.
   - **Verdict:** Proven
15. The map shows the four names and every way back, at computer and phone width, in English, German and Italian.
   - **Did:** Opened How it builds in each language at 1700 and 390 px and panned it.
   - **Saw:** Build, All tests, Try it, Merge (translated) and the ways back are drawn; no console errors.
     ![](issue-940-check-map-en.png)
     ![](issue-940-check-map-de.png)
     ![](issue-940-check-map-it.png)
     ![](issue-940-check-phone-en.png)
   - **Verdict:** Proven
16. The run file compares the time of the first cards with the 8 cards of 24 December.
   - **Verdict:** Not proven: No real card has gone through the new line yet; the run file says how to take the times.
   - **Look at:** Step times of the first real cards after the upgrade
   - **Try it:** After a few cards have run on the new line, open How it builds, then History.
   - **Should see:** The share of time in Build, All tests and Try it, to set against 12%, 45% and 34%.

## Feature check limited

The time comparison needs real cards on the new line, which exist only after this is merged and upgraded to.

## Not checked

- Noticed: after your Merge, a 'not checked' line worded differently from before brings the card back to Review once.
- Noticed: the Live tab of a Merge or Resolve lists Build and Check if main fixes it as still to come, though neither runs.

## Next step

Everything was seen working or shown by tests. Only the time comparison with the 8 earlier cards is open, and it can be done once real cards have run.

<!-- software-factory:check {"promises":[{"promise":"A card goes Build, All tests, Try it, Merge; all tests run once and Try it once.","verdict":"proven","did":"Built two demo cards with the real Claude and followed them to Review and through Merge. Ran four-steps.test.ts 'a card straight through'.","saw":"Each card ran take, sync, check-main, Build, All tests, Try it, pull request, Everything proven?, once each. The test passed.","mocked":"The demo's local board and git stand in for GitHub."},{"promise":"Build ends by tidying up and writing down what it learned, and runs only the tests near its change.","verdict":"proven","did":"Read what the demo cards' Build agents ran, and the line on screen.","saw":"No Refactor or Record learnings steps; the Build turn wrote the learnings and ran only the shipping test with node --test."},{"promise":"With red tests, Try it doesn't start before they are green.","verdict":"proven","did":"Ran four-steps.test.ts 'red tests: Try it does not start before they are green'.","saw":"Passed: the order is tests, tests, then Try it."},{"promise":"A product fix made by Try it runs all tests again but not Try it; writing only its run file runs neither.","verdict":"proven","did":"Ran four-steps.test.ts 'Try it fixes a word in the product' and 'Try it writes only in the runs folder'.","saw":"Both passed: tests run twice with Try it once, and once each."},{"promise":"Main moved before the merge: all tests run again, Try it doesn't.","verdict":"proven","did":"Ran four-steps.test.ts 'main moved before the merge' and 'the owner's Merge, main merges cleanly'.","saw":"Both passed: a second tests run and no second Try it."},{"promise":"Main clashed or the tests went red and the product was changed: all tests and Try it again, also after your Merge or Resolve.","verdict":"proven","did":"In the demo, merged the shipping card, then pressed Merge on the express card, which changed the same files. Ran the clash and red-test cases in four-steps.test.ts.","saw":"Resolve conflicts, All tests, Try it with the real Claude, then Review saying something was open that was not when Merge was pressed. The tests passed.","screenshots":["factory/runs/issue-940-check-merge-looked-again.png"]},{"promise":"Changes asked for by that second look show on the card, with a button to send them back.","verdict":"proven","did":"Put the factory's own note for this case on the demo card, opened it, pressed Merge and cancelled, then pressed Send back to the builder.","saw":"'Something is broken' with the change text; Merge asked 'Merge it anyway?'; Send back moved the card to To do with the fault.","mocked":"The note came from the behaviour test, with the agent's answer made up.","screenshots":["factory/runs/issue-940-check-asks-changes.png"]},{"promise":"A server-only card: no browser is opened and every promise names its test.","verdict":"proven","did":"Read what the Try it agents of both demo cards did and reported.","saw":"No browser call; they ran the shipping tests and reported the card ready."},{"promise":"For a bug, Try it says whether the cause was corrected or only covered up, and a cover-up goes back to Build.","verdict":"proven","did":"Gave a fresh agent with the new check skill a fix that only swallows the error. In the first check a real demo bug card was built and tried.","saw":"The agent answered back: 'The bug is covered up, not corrected'.","mocked":"A tiny made-up repository; a fresh agent stood in for the factory's Try it step."},{"promise":"Try it stops at 15 minutes and the card waits in Review with what was not tried.","verdict":"proven","did":"Gave a fresh agent the new check skill, four promises and a clock that passed 15 minutes after the first. Opened a Review card with things not seen. Ran merge-step.test.ts 'a limited check'.","saw":"It proved one, marked three 'Not tried: the 15 minutes had run out' and gave a limited check; the card shows what was not seen with Works and Doesn't work.","mocked":"A made-up clock and command-line product; the Review card is a made-up one. The limit is an instruction to the agent, not a timer.","screenshots":["factory/runs/issue-940-check-limited-review.png"]},{"promise":"A test failing once in an untouched file lets the card go on with one Backlog card; failing twice is red.","verdict":"proven","did":"Ran unreliable.test.ts.","saw":"Passed: passes alone gives one card even the second time, fails again stays red, a changed file is red at once."},{"promise":"A restart carries on without doing finished work again.","verdict":"proven","did":"Restarted the server while Try it was running on a demo card. Ran the restart cases in four-steps.test.ts.","saw":"Build was not repeated, All tests passed without running again, Try it was made again because it was cut off. The tests passed."},{"promise":"A team's line that names Refactor still loads, and the upgrade takes the name out; leaving out the check works as before.","verdict":"proven","did":"Added such a line in the demo and opened it under How it builds. Ran upgrade-lines-steps.test.ts and builder-lines.test.ts.","saw":"The line 'Small change' loaded and drew; the upgrade step removes the names and says so in one line.","screenshots":["factory/runs/issue-940-check-team-line.png"]},{"promise":"Cards under way during the upgrade carry on at the matching step.","verdict":"proven","did":"Ran four-steps.test.ts 'a card stopped at the old feature check is tested before it is tried' and 'a card in Review from before 0.16.6'.","saw":"Both passed."},{"promise":"The map shows the four names and every way back, at computer and phone width, in English, German and Italian.","verdict":"proven","did":"Opened How it builds in each language at 1700 and 390 px and panned it.","saw":"Build, All tests, Try it, Merge (translated) and the ways back are drawn; no console errors.","screenshots":["factory/runs/issue-940-check-map-en.png","factory/runs/issue-940-check-map-de.png","factory/runs/issue-940-check-map-it.png","factory/runs/issue-940-check-phone-en.png"]},{"promise":"The run file compares the time of the first cards with the 8 cards of 24 December.","verdict":"not-proven","why":"No real card has gone through the new line yet; the run file says how to take the times.","look_at":"Step times of the first real cards after the upgrade","try_it":"After a few cards have run on the new line, open How it builds, then History.","should_see":"The share of time in Build, All tests and Try it, to set against 12%, 45% and 34%."}],"limited":"The time comparison needs real cards on the new line, which exist only after this is merged and upgraded to.","not_checked":["Noticed: after your Merge, a 'not checked' line worded differently from before brings the card back to Review once.","Noticed: the Live tab of a Merge or Resolve lists Build and Check if main fixes it as still to come, though neither runs."],"next_step":{"answer":"safe","say":"Everything was seen working or shown by tests. Only the time comparison with the 8 earlier cards is open, and it can be done once real cards have run."},"try_it":{"open":"/factory/flow"}} -->

<!-- prettier-ignore-end -->
