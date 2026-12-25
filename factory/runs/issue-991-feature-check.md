# Feature check of card #991

<!-- prettier-ignore-start -->

`npm run demo:case -- <name>` adds a card with real code to the demo: ready to merge, main moved on, clashes, red tests or unfinished work. With no name, or an unknown one, it lists the cases. It works only in a demo project, and agents that change code may run exactly this command without it being judged; pushing and `gh` stay refused. After main brought Merge on the spot, the cases were merged again in the running demo.

## Proof

Not proven: promises 15, 16.

1. One command makes a case and says in a line what it made and where to see it.
   - **Did:** Ran npm run demo:case -- <name> for all five cases while the demo server ran.
   - **Saw:** Each printed one line, for example: Made #913 "Deliver an order in two days (ready to merge)": in Review on the demo's Factory page, with its address.
   - **Verdict:** Proven
2. With no name or an unknown one, it lists the cases with one line each.
   - **Did:** Ran npm run demo:case again; the unknown name was tried in the earlier check and its test passed now.
   - **Saw:** Five cases, one line each.
   - **Verdict:** Proven
3. The new card shows on the demo's Factory page like any other, without a restart and with no new screen.
   - **Did:** In the earlier check, left the Factory page open and made a ready card from the shell.
   - **Saw:** The card appeared in Review without a reload, looking like the other cards there.
     ![](issue-991-check-ready.png)
   - **Verdict:** Proven
4. Ready to merge: a card in Review with real code and a pull request, everything proven, and Merge merges it.
   - **Did:** Made a ready card, opened it, pressed Merge, waited, then reloaded and read the demo's main.
   - **Saw:** Before: Ready to merge, pull request Open. Then: Running all tests. After: #913 in Done, pull request Merged, and main holds till/card-913.mjs with its test.
     ![](issue-991-r2-ready.png)
     ![](issue-991-r2-merging.png)
     ![](issue-991-r2-done.png)
   - **Verdict:** Proven
5. Main moved on: main has newer work that does not clash, and the card is handled like a real one.
   - **Did:** Made main-moved-on and pressed Merge.
   - **Saw:** #914 went to Done, and main holds 'Bring in the latest main' followed by the merge of the card.
   - **Verdict:** Proven
6. Clashes: main changed the same lines, and Merge does what it does on a real card.
   - **Did:** Made clashes, pressed Merge and waited for the merge job.
   - **Saw:** 'Settling 1 file', then the card stopped with the question: 'How many days should delivering an order take in till/card-915.mjs: 2 (this card) or 6 (the newer change on main)?' with two answers to pick. No answer was sent.
     ![](issue-991-r2-clash-after.png)
   - **Verdict:** Proven
7. Red tests: the same as ready to merge, but the card's tests fail.
   - **Did:** Made red-tests, ran the case's test, then pressed Merge on the card.
   - **Saw:** The test of the case passes, showing the branch's test fails. Merge showed 'Fixing the tests', the test was changed to expect two days, and the card was merged.
     ![](issue-991-r2-red-after.png)
   - **Verdict:** Proven
8. Unfinished work: a card whose copy holds changes not committed and a commit not pushed, and it can be resumed.
   - **Did:** Made unfinished-work, opened the card and looked at its copy. Resume was pressed in the earlier check, before main was brought in, and not again.
   - **Saw:** Held, built on this computer, with Resume. The copy has one commit not pushed, one changed file and one new file. Earlier, the real builder carried such a card to Review.
     ![](issue-991-r2-unfinished.png)
     ![](issue-991-check-resumed.png)
   - **Verdict:** Proven
9. Each run makes a new card, and the cards already there stay as they are.
   - **Did:** Made five cards one after another.
   - **Saw:** #913 to #917 were all new numbers, and the other cards stayed.
   - **Verdict:** Proven
10. It works only on a demo project; anywhere else it refuses and changes nothing.
   - **Did:** Ran packages/server/test/demo-case.test.ts, test 'outside a demo project it refuses and changes nothing'.
   - **Saw:** Passed: a card's copy, a look-alike project, a plain folder and a demo whose code would go elsewhere are refused, with nothing changed.
   - **Verdict:** Proven
11. What it makes stays in the demo project and its made-up code host; nothing reaches the outside.
   - **Did:** Read scripts/demo-case/make.ts and demo.ts, and looked at the demo's code host after making the cases.
   - **Saw:** It refuses unless the project's origin is the code host inside the demo. The new branches are there, and its only web request asks the running demo to read its board.
   - **Verdict:** Proven
12. If a case cannot be made, it says why and leaves nothing half done.
   - **Did:** Ran the two failure tests in demo-case.test.ts.
   - **Saw:** Passed: a failure after the push, and one halfway through unfinished work, leave branches, cards, pull requests and claims as before.
   - **Verdict:** Proven
13. Agents may run exactly this command unjudged; pushing and gh stay refused, and a chained command does not slip through.
   - **Did:** In the earlier check, ran the real Claude Code with this branch's rules, without auto mode's judge, in a throwaway folder, and agent-allowed.test.ts. The rules did not change since.
   - **Mocked:** A throwaway folder whose demo:case only prints a line.
   - **Saw:** Both forms of the command ran. With && or ; before a touch, the whole call was refused. Without the new rule the command itself was refused. The test shows push and gh are still refused.
   - **Verdict:** Proven
14. Agents are told where to read about the command, and a new case is a small thing to add.
   - **Did:** Read packages/server/product.json, the demo board lesson (updated for the new Merge) and scripts/demo-case/cases.ts.
   - **Saw:** A line or two in the stand-ins and real AI notes and in the lesson. A case is one entry in one list.
   - **Verdict:** Proven
15. The card also shows at once in the demo started by npm run acme.
   - **Did:** In the earlier check, started npm run acme, made a ready card, read the board data, stopped it.
   - **Verdict:** Not proven: The card was in that demo's board data at once, but its page was not looked at: that demo could not be kept running while the browser looked.
   - **Look at:** A new case card in the npm run acme demo
   - **Try it:** Start the demo with npm run acme, open its Factory page, then run npm run demo:case -- ready-to-merge.
   - **Should see:** A new card appears in Review without reloading the page.
16. An agent running on Codex can set up a case too.
   - **Verdict:** Not proven: Codex is not installed on this computer. The code gives Codex's build steps full access, so writing to the demo folder should work, but it was not tried.
   - **Look at:** The command run by a Codex builder
   - **Try it:** On a computer with Codex, let a Codex builder run npm run demo:case -- ready-to-merge.
   - **Should see:** The command says it made a card, and nothing is refused.

## Feature check limited

Codex is not installed here, so no Codex agent ran the command. The page of the npm run acme demo was not looked at, only its board data. To try them: run the command from a Codex builder, and watch the npm run acme Factory page while making a case.

## Not checked

- Auto mode's own judgement of the command: the rules were tried without the judge.
- Noticed: an open card panel still shows the Merge box and 'Open' after its card is merged, until the page is reloaded. This card did not change that screen.
- Noticed: the product has no example settings file for packages/server/.env or packages/dashboard/.env.

## Next step

All five cases work with the new Merge: three merged, and the clashing one asks which delivery time wins. Not seen: a Codex agent using the command, and the page of the second demo. If either fails, only setting up a test case is affected. Also know: in any project, an agent may now run whatever that project files under this command name without it being judged.

<!-- software-factory:check {"promises":[{"promise":"One command makes a case and says in a line what it made and where to see it.","verdict":"proven","did":"Ran npm run demo:case -- \u003cname\u003e for all five cases while the demo server ran.","saw":"Each printed one line, for example: Made #913 \"Deliver an order in two days (ready to merge)\": in Review on the demo's Factory page, with its address."},{"promise":"With no name or an unknown one, it lists the cases with one line each.","verdict":"proven","did":"Ran npm run demo:case again; the unknown name was tried in the earlier check and its test passed now.","saw":"Five cases, one line each."},{"promise":"The new card shows on the demo's Factory page like any other, without a restart and with no new screen.","verdict":"proven","did":"In the earlier check, left the Factory page open and made a ready card from the shell.","saw":"The card appeared in Review without a reload, looking like the other cards there.","screenshots":["factory/runs/issue-991-check-ready.png"]},{"promise":"Ready to merge: a card in Review with real code and a pull request, everything proven, and Merge merges it.","verdict":"proven","did":"Made a ready card, opened it, pressed Merge, waited, then reloaded and read the demo's main.","saw":"Before: Ready to merge, pull request Open. Then: Running all tests. After: #913 in Done, pull request Merged, and main holds till/card-913.mjs with its test.","screenshots":["factory/runs/issue-991-r2-ready.png","factory/runs/issue-991-r2-merging.png","factory/runs/issue-991-r2-done.png"]},{"promise":"Main moved on: main has newer work that does not clash, and the card is handled like a real one.","verdict":"proven","did":"Made main-moved-on and pressed Merge.","saw":"#914 went to Done, and main holds 'Bring in the latest main' followed by the merge of the card.","doubts":[3,4]},{"promise":"Clashes: main changed the same lines, and Merge does what it does on a real card.","verdict":"proven","did":"Made clashes, pressed Merge and waited for the merge job.","saw":"'Settling 1 file', then the card stopped with the question: 'How many days should delivering an order take in till/card-915.mjs: 2 (this card) or 6 (the newer change on main)?' with two answers to pick. No answer was sent.","doubts":[3],"screenshots":["factory/runs/issue-991-r2-clash-after.png"]},{"promise":"Red tests: the same as ready to merge, but the card's tests fail.","verdict":"proven","did":"Made red-tests, ran the case's test, then pressed Merge on the card.","saw":"The test of the case passes, showing the branch's test fails. Merge showed 'Fixing the tests', the test was changed to expect two days, and the card was merged.","doubts":[4],"screenshots":["factory/runs/issue-991-r2-red-after.png"]},{"promise":"Unfinished work: a card whose copy holds changes not committed and a commit not pushed, and it can be resumed.","verdict":"proven","did":"Made unfinished-work, opened the card and looked at its copy. Resume was pressed in the earlier check, before main was brought in, and not again.","saw":"Held, built on this computer, with Resume. The copy has one commit not pushed, one changed file and one new file. Earlier, the real builder carried such a card to Review.","doubts":[3],"screenshots":["factory/runs/issue-991-r2-unfinished.png","factory/runs/issue-991-check-resumed.png"]},{"promise":"Each run makes a new card, and the cards already there stay as they are.","verdict":"proven","did":"Made five cards one after another.","saw":"#913 to #917 were all new numbers, and the other cards stayed."},{"promise":"It works only on a demo project; anywhere else it refuses and changes nothing.","verdict":"proven","did":"Ran packages/server/test/demo-case.test.ts, test 'outside a demo project it refuses and changes nothing'.","saw":"Passed: a card's copy, a look-alike project, a plain folder and a demo whose code would go elsewhere are refused, with nothing changed."},{"promise":"What it makes stays in the demo project and its made-up code host; nothing reaches the outside.","verdict":"proven","did":"Read scripts/demo-case/make.ts and demo.ts, and looked at the demo's code host after making the cases.","saw":"It refuses unless the project's origin is the code host inside the demo. The new branches are there, and its only web request asks the running demo to read its board."},{"promise":"If a case cannot be made, it says why and leaves nothing half done.","verdict":"proven","did":"Ran the two failure tests in demo-case.test.ts.","saw":"Passed: a failure after the push, and one halfway through unfinished work, leave branches, cards, pull requests and claims as before."},{"promise":"Agents may run exactly this command unjudged; pushing and gh stay refused, and a chained command does not slip through.","verdict":"proven","did":"In the earlier check, ran the real Claude Code with this branch's rules, without auto mode's judge, in a throwaway folder, and agent-allowed.test.ts. The rules did not change since.","saw":"Both forms of the command ran. With && or ; before a touch, the whole call was refused. Without the new rule the command itself was refused. The test shows push and gh are still refused.","mocked":"A throwaway folder whose demo:case only prints a line.","doubts":[1,2]},{"promise":"Agents are told where to read about the command, and a new case is a small thing to add.","verdict":"proven","did":"Read packages/server/product.json, the demo board lesson (updated for the new Merge) and scripts/demo-case/cases.ts.","saw":"A line or two in the stand-ins and real AI notes and in the lesson. A case is one entry in one list."},{"promise":"The card also shows at once in the demo started by npm run acme.","verdict":"not-proven","why":"The card was in that demo's board data at once, but its page was not looked at: that demo could not be kept running while the browser looked.","did":"In the earlier check, started npm run acme, made a ready card, read the board data, stopped it.","doubts":[5],"look_at":"A new case card in the npm run acme demo","try_it":"Start the demo with npm run acme, open its Factory page, then run npm run demo:case -- ready-to-merge.","should_see":"A new card appears in Review without reloading the page."},{"promise":"An agent running on Codex can set up a case too.","verdict":"not-proven","why":"Codex is not installed on this computer. The code gives Codex's build steps full access, so writing to the demo folder should work, but it was not tried.","doubts":[6],"look_at":"The command run by a Codex builder","try_it":"On a computer with Codex, let a Codex builder run npm run demo:case -- ready-to-merge.","should_see":"The command says it made a card, and nothing is refused."}],"limited":"Codex is not installed here, so no Codex agent ran the command. The page of the npm run acme demo was not looked at, only its board data. To try them: run the command from a Codex builder, and watch the npm run acme Factory page while making a case.","not_checked":["Auto mode's own judgement of the command: the rules were tried without the judge.","Noticed: an open card panel still shows the Merge box and 'Open' after its card is merged, until the page is reloaded. This card did not change that screen.","Noticed: the product has no example settings file for packages/server/.env or packages/dashboard/.env."],"next_step":{"answer":"safe","say":"All five cases work with the new Merge: three merged, and the clashing one asks which delivery time wins. Not seen: a Codex agent using the command, and the page of the second demo. If either fails, only setting up a test case is affected. Also know: in any project, an agent may now run whatever that project files under this command name without it being judged."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
