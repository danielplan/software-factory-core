# Feature check of card #1023

<!-- prettier-ignore-start -->

Build and Try it now tell the AI only what it can't know and what would do real harm. Five pages are gone (Build: bugs, red tests, design rules; Try it: bugs, hard to see), and the few protecting sentences moved into the main pages. The builder's own messages for these two steps were cut the same way. Two general lines in Try it's main page that the plan's table did not name went too ("Click, type, go back, reload" and "Look for what would hurt most…"). An upgrade removes a project's unchanged copy of a gone page and keeps a changed one, naming it. A decision record states the one test for a line. The steps and the rules for merging are unchanged. Nothing for a company to do by hand.

I made no code changes while checking.

Noticed:
- The demo project's factory ignore file lacks `scratch/`, so the trial card's Build committed its scratch logs. Try it noticed and removed them.
- The upgrade step is numbered 0.16.8. If that release goes out before this merges, it needs the next number.
- An example settings file for Kobble's server and page would help.

In the demo project I made card #916 (a line about free delivery on the shop's home). It is now in Review there. I moved #48 and #49 to Backlog and switched the builder off again.

## Proof

Not proven: promise 9.

1. "How it builds" shows the shorter pages for Build, Resolve conflicts and Try it.
   - **Did:** Opened Factory, then How it builds, tapped Build and opened docs/screens.md, then tapped Try it and Resolve conflicts.
   - **Saw:** Build and Resolve conflicts list SKILL.md, keys.md, our-way.md and screens.md. Try it lists SKILL.md, our-way.md and screens.md. The screens page shows the four lines. No console errors.
     ![](issue-1023-check-build.png)
     ![](issue-1023-check-tryit.png)
     ![](issue-1023-check-screens-page.png)
   - **Verdict:** Proven
2. A real card goes through Build and Try it with the shorter pages: a picture before the change, the change tried on screen, and nothing ticked that was not seen.
   - **Did:** In the demo project, made card #916 (say on the shop home that delivery is free from 50 euros), moved it to To do, switched the builder on, then read the card's page and its branch.
   - **Mocked:** The demo project is made up. The AI is the real one. In the card's copy, Try it answered the shop's item request itself and said so.
   - **Saw:** It reached Review with before and after pictures and the line "Delivery is free from €50." under the heading. Two lines are ticked and one is left open: "Your copy's shop shows 'The data could not be loaded' because /api/items answers 404". It also warned: "Check that delivery really is free from €50."
     ![](issue-1023-check-916-page.png)
     ![](issue-1023-check-916-home.png)
   - **Verdict:** Proven
3. An agent in Build or Try it is told only what it can't know and what would do real harm: the pages and builder messages the plan lists are cut as planned, and keys.md stays.
   - **Did:** Read the whole change to the skill pages and the builder's messages against the plan's table, and every remaining Build and Try it page.
   - **Saw:** The five pages are deleted. The named sentences are in build/SKILL.md, try-it/SKILL.md and screens.md. Stand-in, real AI, shell, clash and red-test messages are cut to facts and protection. keys.md is unchanged.
   - **Verdict:** Proven
4. The steps stay Build, All tests, Try it, Merge, what decides a merge is unchanged, and a team's own pages keep winning.
   - **Did:** Looked at the drawn line in How it builds, read the change to the flow and page-loading code, and ran the four-steps and first-message tests.
   - **Saw:** The line shows the same steps and routes. Only the pointer to the red-tests page left the flow. A project's own page still replaces Kobble's. The tests passed.
     ![](issue-1023-check-tryit.png)
   - **Verdict:** Proven
5. No text an agent reads points to a page that is gone.
   - **Did:** Searched the packages and docs for the five page names and ran packages/server/test/pages-gone.test.ts with the tests near the change (67 passed).
   - **Saw:** Outside tests, the names appear only in the upgrade's own list of removed pages. The test "no text of the builder or its pages points to a page that is gone" passed.
   - **Verdict:** Proven
6. An upgrade removes a project's unchanged copy of a gone page, and keeps a changed one, named, with a hint to our-way.md.
   - **Did:** Made a project from the released 0.16.7 example company, added four unchanged pages, one changed page and an own our-way page, and ran the real upgrade code to 0.16.8.
   - **Mocked:** The older project was made from the released example company with the old pages added by hand. No release has shipped these pages yet.
   - **Saw:** Four lines "Removed factory/…: Kobble no longer has this page." For try-it/docs/bugs.md: "which you changed: it stays as it is. Put what still matters into factory/try-it/docs/our-way.md." The old copies in the skill folders were gone too.
   - **Verdict:** Proven
7. A decision record states the one test for a line, and the page about how agents' texts are written links to it.
   - **Did:** Read decision 1023, the decisions index and docs/explanation/agents-as-a-core-and-texts.md.
   - **Saw:** The record says a line stays only when the agent can't know it by itself or breaking it does real harm. Both the index and the explanation page link to it.
   - **Verdict:** Proven
8. The card's page shows the comparison in one small table and names each line that came back.
   - **Did:** Read the builder's description that opens the pull request, and the run file.
   - **Saw:** One table of eight rows compares the longer and shorter pages, followed by "No line came back" and the one difference in the bug case.
   - **Verdict:** Proven
9. Side by side with the real AI, the shorter pages miss nothing in most runs that the longer ones found in most runs.
   - **Verdict:** Not proven: The builder ran the 16 comparison runs and I did not repeat them. They ran outside the factory's own steps, without a browser, and the Try it times are unreliable.
   - **Look at:** The comparison table in the pull request
   - **Try it:** Read the table under "Does shorter still work?" and the note about the bug case below it.
   - **Should see:** In every row the shorter pages find at least as much as the longer ones.

## Feature check limited

The side-by-side comparison takes many long AI runs, more than this check's time. I ran one real card with the shorter pages instead. The owner can judge the comparison from the table in the pull request.

## Next step

The shorter pages are in place and one real card went through them well. I did not repeat the side-by-side comparison; if a later card misses something, the line can be put back.

<!-- software-factory:check {"promises":[{"promise":"\"How it builds\" shows the shorter pages for Build, Resolve conflicts and Try it.","verdict":"proven","did":"Opened Factory, then How it builds, tapped Build and opened docs/screens.md, then tapped Try it and Resolve conflicts.","saw":"Build and Resolve conflicts list SKILL.md, keys.md, our-way.md and screens.md. Try it lists SKILL.md, our-way.md and screens.md. The screens page shows the four lines. No console errors.","screenshots":["factory/runs/issue-1023-check-build.png","factory/runs/issue-1023-check-tryit.png","factory/runs/issue-1023-check-screens-page.png"]},{"promise":"A real card goes through Build and Try it with the shorter pages: a picture before the change, the change tried on screen, and nothing ticked that was not seen.","verdict":"proven","did":"In the demo project, made card #916 (say on the shop home that delivery is free from 50 euros), moved it to To do, switched the builder on, then read the card's page and its branch.","saw":"It reached Review with before and after pictures and the line \"Delivery is free from €50.\" under the heading. Two lines are ticked and one is left open: \"Your copy's shop shows 'The data could not be loaded' because /api/items answers 404\". It also warned: \"Check that delivery really is free from €50.\"","mocked":"The demo project is made up. The AI is the real one. In the card's copy, Try it answered the shop's item request itself and said so.","screenshots":["factory/runs/issue-1023-check-916-page.png","factory/runs/issue-1023-check-916-home.png"]},{"promise":"An agent in Build or Try it is told only what it can't know and what would do real harm: the pages and builder messages the plan lists are cut as planned, and keys.md stays.","verdict":"proven","did":"Read the whole change to the skill pages and the builder's messages against the plan's table, and every remaining Build and Try it page.","saw":"The five pages are deleted. The named sentences are in build/SKILL.md, try-it/SKILL.md and screens.md. Stand-in, real AI, shell, clash and red-test messages are cut to facts and protection. keys.md is unchanged."},{"promise":"The steps stay Build, All tests, Try it, Merge, what decides a merge is unchanged, and a team's own pages keep winning.","verdict":"proven","did":"Looked at the drawn line in How it builds, read the change to the flow and page-loading code, and ran the four-steps and first-message tests.","saw":"The line shows the same steps and routes. Only the pointer to the red-tests page left the flow. A project's own page still replaces Kobble's. The tests passed.","screenshots":["factory/runs/issue-1023-check-tryit.png"]},{"promise":"No text an agent reads points to a page that is gone.","verdict":"proven","did":"Searched the packages and docs for the five page names and ran packages/server/test/pages-gone.test.ts with the tests near the change (67 passed).","saw":"Outside tests, the names appear only in the upgrade's own list of removed pages. The test \"no text of the builder or its pages points to a page that is gone\" passed."},{"promise":"An upgrade removes a project's unchanged copy of a gone page, and keeps a changed one, named, with a hint to our-way.md.","verdict":"proven","did":"Made a project from the released 0.16.7 example company, added four unchanged pages, one changed page and an own our-way page, and ran the real upgrade code to 0.16.8.","saw":"Four lines \"Removed factory/…: Kobble no longer has this page.\" For try-it/docs/bugs.md: \"which you changed: it stays as it is. Put what still matters into factory/try-it/docs/our-way.md.\" The old copies in the skill folders were gone too.","mocked":"The older project was made from the released example company with the old pages added by hand. No release has shipped these pages yet.","doubts":[3]},{"promise":"A decision record states the one test for a line, and the page about how agents' texts are written links to it.","verdict":"proven","did":"Read decision 1023, the decisions index and docs/explanation/agents-as-a-core-and-texts.md.","saw":"The record says a line stays only when the agent can't know it by itself or breaking it does real harm. Both the index and the explanation page link to it."},{"promise":"The card's page shows the comparison in one small table and names each line that came back.","verdict":"proven","did":"Read the builder's description that opens the pull request, and the run file.","saw":"One table of eight rows compares the longer and shorter pages, followed by \"No line came back\" and the one difference in the bug case."},{"promise":"Side by side with the real AI, the shorter pages miss nothing in most runs that the longer ones found in most runs.","verdict":"not-proven","why":"The builder ran the 16 comparison runs and I did not repeat them. They ran outside the factory's own steps, without a browser, and the Try it times are unreliable.","doubts":[1,2],"look_at":"The comparison table in the pull request","try_it":"Read the table under \"Does shorter still work?\" and the note about the bug case below it.","should_see":"In every row the shorter pages find at least as much as the longer ones."}],"limited":"The side-by-side comparison takes many long AI runs, more than this check's time. I ran one real card with the shorter pages instead. The owner can judge the comparison from the table in the pull request.","next_step":{"answer":"safe","say":"The shorter pages are in place and one real card went through them well. I did not repeat the side-by-side comparison; if a later card misses something, the line can be put back."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
