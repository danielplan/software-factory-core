# Feature check of card #991

<!-- prettier-ignore-start -->

`npm run demo:case -- <name>` adds a card with real code to the demo: ready to merge, main moved on, clashes, red tests or unfinished work. With no name, or an unknown one, it lists the cases. Each card gets its own code in a small made-up product. The command works only in a demo project. Agents that change code may run exactly this command without it being judged, and pushing and `gh` stay refused.

## Proof

Not proven: promises 15, 16.

1. One command makes a case and says in a line what it made and where to see it.
   - **Did:** Ran npm run demo:case -- <name> for all five cases while the demo server ran.
   - **Saw:** Each printed one line, for example: Made #914 "Deliver an order in two days (ready to merge)": in Review on the demo's Factory page, with its address. Cases that add work to main also said that older cards will be sent back to To do.
   - **Verdict:** Proven
2. With no name or an unknown one, it lists the cases with one line each.
   - **Did:** Ran npm run demo:case, then npm run demo:case -- nope.
   - **Saw:** Five cases, one line each. The unknown name first said: There is no case "nope".
   - **Verdict:** Proven
3. The new card shows on the demo's Factory page like any other, without a restart and with no new screen.
   - **Did:** Left the Factory page open and made a ready card from the shell.
   - **Saw:** #914 appeared in Review without a reload, looking like the other cards there.
     ![](issue-991-check-ready.png)
   - **Verdict:** Proven
4. Ready to merge: a card in Review with real code and a pull request, everything proven, and Merge merges it.
   - **Did:** Opened #914 and pressed Merge, then read the demo's main.
   - **Saw:** Before: Ready to merge, pull request Open. After: Done, pull request Merged, and main holds till/card-914.mjs with its test.
     ![](issue-991-check-ready.png)
   - **Verdict:** Proven
5. Main moved on: main has newer work that does not clash, and the card is handled like a real one.
   - **Did:** Made main-moved-on, pressed Merge, then switched the builder on.
   - **Saw:** Merge sent #917 to To do. The real builder brought main in without a clash, ran the checks and merged it; the card is in Done.
     ![](issue-991-check-moved-after.png)
   - **Verdict:** Proven
6. Clashes: main changed the same lines, and Merge does what it does on a real card.
   - **Did:** Made clashes, pressed Merge, then switched the builder on.
   - **Saw:** #915 went to To do with the ask to bring in main. The real builder hit the clash in the delivery time (2 days against 6), asked which should win, and left the card stuck with a request to say how the two go together.
     ![](issue-991-check-clash-after.png)
   - **Verdict:** Proven
7. Red tests: the same as ready to merge, but the card's tests fail.
   - **Did:** Made red-tests, opened the card, and ran the test on its branch.
   - **Saw:** #918 is in Review with a pull request. Its test fails: 2 days, expected 1.
     ![](issue-991-check-red.png)
   - **Verdict:** Proven
8. Unfinished work: a card whose copy holds changes not committed and a commit not pushed, and it can be resumed.
   - **Did:** Made unfinished-work, looked at its copy, pressed Resume with the builder on.
   - **Saw:** #916 showed Held, built on this computer. The copy had one commit not pushed, one changed file and one new file. The real builder then carried it to Review, Ready to merge.
     ![](issue-991-check-unfinished.png)
     ![](issue-991-check-resumed.png)
   - **Verdict:** Proven
9. Each run makes a new card, and the cards already there stay as they are.
   - **Did:** Made ready-to-merge twice and then the other cases.
   - **Saw:** #913 to #918 were all new numbers. #913 stayed in Review while the others were made and merged.
   - **Verdict:** Proven
10. It works only on a demo project; anywhere else it refuses and changes nothing.
   - **Did:** Read and ran packages/server/test/demo-case.test.ts, test "outside a demo project it refuses and changes nothing".
   - **Saw:** Passed: a card's copy, a look-alike project without the demo mark, a plain folder and a demo whose code would go elsewhere are all refused, with branches, files, cards and pull requests unchanged.
   - **Verdict:** Proven
11. What it makes stays in the demo project and its made-up code host; nothing reaches the outside.
   - **Did:** Read scripts/demo-case/make.ts and demo.ts, and looked at the demo's code host after making the cases.
   - **Saw:** It refuses unless the project's origin is the code host inside the demo. The new branches are there, and its only web request asks the running demo to read its board.
   - **Verdict:** Proven
12. If a case cannot be made, it says why and leaves nothing half done.
   - **Did:** Ran the two failure tests in demo-case.test.ts.
   - **Saw:** Passed: a failure after the push, and one halfway through unfinished work, each say the case could not be made and leave branches, cards, pull requests and claims as before.
   - **Verdict:** Proven
13. Agents may run exactly this command unjudged; pushing and gh stay refused, and a chained command does not slip through.
   - **Did:** Ran the real Claude Code with this branch's rules, without auto mode's judge, in a throwaway folder where demo:case only prints. Ran agent-allowed.test.ts.
   - **Mocked:** A throwaway folder whose demo:case only prints a line, so nothing could be changed.
   - **Saw:** Both forms of the command ran. With && or ; before a touch, the whole call was refused. Without the new rule the command itself was refused. The test shows push and gh are still refused.
   - **Verdict:** Proven
14. Agents are told where to read about the command, and a new case is a small thing to add.
   - **Did:** Read the changes to packages/server/product.json, the demo board lesson and scripts/demo-case/cases.ts.
   - **Saw:** A line or two in the stand-ins and real AI notes and in the lesson. A case is one entry in one list.
   - **Verdict:** Proven
15. The card also shows at once in the demo started by npm run acme.
   - **Did:** Started npm run acme, made a ready card, read the board data, stopped it.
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
- Noticed: when the builder asks which side of a clash should win, the card shows a general 'could not settle it' message and 'Factory problem' instead of its question. This card did not change that.
- Noticed: the product has no example settings file for packages/server/.env or packages/dashboard/.env.

## Next step

All five cases worked in the demo, including Merge and the real builder. Not seen: a Codex agent using the command, and the page of the second demo. If either fails, only setting up a test case is affected. Also know: in any project, an agent may now run whatever that project files under this command name without it being judged.

<!-- software-factory:check {"promises":[{"promise":"One command makes a case and says in a line what it made and where to see it.","verdict":"proven","did":"Ran npm run demo:case -- \u003cname\u003e for all five cases while the demo server ran.","saw":"Each printed one line, for example: Made #914 \"Deliver an order in two days (ready to merge)\": in Review on the demo's Factory page, with its address. Cases that add work to main also said that older cards will be sent back to To do."},{"promise":"With no name or an unknown one, it lists the cases with one line each.","verdict":"proven","did":"Ran npm run demo:case, then npm run demo:case -- nope.","saw":"Five cases, one line each. The unknown name first said: There is no case \"nope\"."},{"promise":"The new card shows on the demo's Factory page like any other, without a restart and with no new screen.","verdict":"proven","did":"Left the Factory page open and made a ready card from the shell.","saw":"#914 appeared in Review without a reload, looking like the other cards there.","screenshots":["factory/runs/issue-991-check-ready.png"]},{"promise":"Ready to merge: a card in Review with real code and a pull request, everything proven, and Merge merges it.","verdict":"proven","did":"Opened #914 and pressed Merge, then read the demo's main.","saw":"Before: Ready to merge, pull request Open. After: Done, pull request Merged, and main holds till/card-914.mjs with its test.","screenshots":["factory/runs/issue-991-check-ready.png"]},{"promise":"Main moved on: main has newer work that does not clash, and the card is handled like a real one.","verdict":"proven","did":"Made main-moved-on, pressed Merge, then switched the builder on.","saw":"Merge sent #917 to To do. The real builder brought main in without a clash, ran the checks and merged it; the card is in Done.","doubts":[3,4],"screenshots":["factory/runs/issue-991-check-moved-after.png"]},{"promise":"Clashes: main changed the same lines, and Merge does what it does on a real card.","verdict":"proven","did":"Made clashes, pressed Merge, then switched the builder on.","saw":"#915 went to To do with the ask to bring in main. The real builder hit the clash in the delivery time (2 days against 6), asked which should win, and left the card stuck with a request to say how the two go together.","doubts":[3],"screenshots":["factory/runs/issue-991-check-clash-after.png"]},{"promise":"Red tests: the same as ready to merge, but the card's tests fail.","verdict":"proven","did":"Made red-tests, opened the card, and ran the test on its branch.","saw":"#918 is in Review with a pull request. Its test fails: 2 days, expected 1.","doubts":[4],"screenshots":["factory/runs/issue-991-check-red.png"]},{"promise":"Unfinished work: a card whose copy holds changes not committed and a commit not pushed, and it can be resumed.","verdict":"proven","did":"Made unfinished-work, looked at its copy, pressed Resume with the builder on.","saw":"#916 showed Held, built on this computer. The copy had one commit not pushed, one changed file and one new file. The real builder then carried it to Review, Ready to merge.","doubts":[3],"screenshots":["factory/runs/issue-991-check-unfinished.png","factory/runs/issue-991-check-resumed.png"]},{"promise":"Each run makes a new card, and the cards already there stay as they are.","verdict":"proven","did":"Made ready-to-merge twice and then the other cases.","saw":"#913 to #918 were all new numbers. #913 stayed in Review while the others were made and merged."},{"promise":"It works only on a demo project; anywhere else it refuses and changes nothing.","verdict":"proven","did":"Read and ran packages/server/test/demo-case.test.ts, test \"outside a demo project it refuses and changes nothing\".","saw":"Passed: a card's copy, a look-alike project without the demo mark, a plain folder and a demo whose code would go elsewhere are all refused, with branches, files, cards and pull requests unchanged."},{"promise":"What it makes stays in the demo project and its made-up code host; nothing reaches the outside.","verdict":"proven","did":"Read scripts/demo-case/make.ts and demo.ts, and looked at the demo's code host after making the cases.","saw":"It refuses unless the project's origin is the code host inside the demo. The new branches are there, and its only web request asks the running demo to read its board."},{"promise":"If a case cannot be made, it says why and leaves nothing half done.","verdict":"proven","did":"Ran the two failure tests in demo-case.test.ts.","saw":"Passed: a failure after the push, and one halfway through unfinished work, each say the case could not be made and leave branches, cards, pull requests and claims as before."},{"promise":"Agents may run exactly this command unjudged; pushing and gh stay refused, and a chained command does not slip through.","verdict":"proven","did":"Ran the real Claude Code with this branch's rules, without auto mode's judge, in a throwaway folder where demo:case only prints. Ran agent-allowed.test.ts.","saw":"Both forms of the command ran. With && or ; before a touch, the whole call was refused. Without the new rule the command itself was refused. The test shows push and gh are still refused.","mocked":"A throwaway folder whose demo:case only prints a line, so nothing could be changed.","doubts":[1,2]},{"promise":"Agents are told where to read about the command, and a new case is a small thing to add.","verdict":"proven","did":"Read the changes to packages/server/product.json, the demo board lesson and scripts/demo-case/cases.ts.","saw":"A line or two in the stand-ins and real AI notes and in the lesson. A case is one entry in one list."},{"promise":"The card also shows at once in the demo started by npm run acme.","verdict":"not-proven","why":"The card was in that demo's board data at once, but its page was not looked at: that demo could not be kept running while the browser looked.","did":"Started npm run acme, made a ready card, read the board data, stopped it.","doubts":[5],"look_at":"A new case card in the npm run acme demo","try_it":"Start the demo with npm run acme, open its Factory page, then run npm run demo:case -- ready-to-merge.","should_see":"A new card appears in Review without reloading the page."},{"promise":"An agent running on Codex can set up a case too.","verdict":"not-proven","why":"Codex is not installed on this computer. The code gives Codex's build steps full access, so writing to the demo folder should work, but it was not tried.","doubts":[6],"look_at":"The command run by a Codex builder","try_it":"On a computer with Codex, let a Codex builder run npm run demo:case -- ready-to-merge.","should_see":"The command says it made a card, and nothing is refused."}],"limited":"Codex is not installed here, so no Codex agent ran the command. The page of the npm run acme demo was not looked at, only its board data. To try them: run the command from a Codex builder, and watch the npm run acme Factory page while making a case.","not_checked":["Auto mode's own judgement of the command: the rules were tried without the judge.","Noticed: when the builder asks which side of a clash should win, the card shows a general 'could not settle it' message and 'Factory problem' instead of its question. This card did not change that.","Noticed: the product has no example settings file for packages/server/.env or packages/dashboard/.env."],"next_step":{"answer":"safe","say":"All five cases worked in the demo, including Merge and the real builder. Not seen: a Codex agent using the command, and the page of the second demo. If either fails, only setting up a test case is affected. Also know: in any project, an agent may now run whatever that project files under this command name without it being judged."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
