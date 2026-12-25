# Feature check of card #994

<!-- prettier-ignore-start -->

The five most opened lessons pages are gone. Each of their 82 lessons is now a check, a better default, a comment at the code, a sentence on a normal page, or dropped, with one row each in a table for the pull request. The lessons pages went from 50 to 45, and their words from 33,683 to 28,021. All docs together also got shorter, by about 5,600 words. Upgrading to 0.16.8 takes the sentence asking agents to write lessons out of a project's ground rules and deletes no page. It also fixes a real fault: the builder ran no check when only a single file listed in `alsoChecks` changed. Nothing changes on screen.

## Proof

Not proven: promises 11, 12.

1. The five most opened pages are worked in and taken away, about 5,400 words together.
   - **Did:** Compared the lessons folder on main and on the branch, and searched the repository outside the run history for the five page names.
   - **Saw:** The five pages are gone (5,494 words). No page outside the run history names them.
   - **Verdict:** Proven
2. Every lesson of the five pages is a row in one table the owner sees in the pull request, with what it said and where it went.
   - **Did:** Counted the lessons on main's five pages and the rows in the table. Read the builder's text for the pull request (factory/runs/issue-994-built.md).
   - **Saw:** 21, 19, 11, 16 and 15 lessons, with exactly as many rows each, 82 in all. The table and the count per destination are in the pull request text.
   - **Verdict:** Proven
3. Each lesson went where the rules say, checked against the code first, and nothing true and useful is lost silently.
   - **Did:** Read all five old pages from main and checked a broad sample of rows against the code, tests, decisions and feature pages they name. Fetched the live stream through the page's dev server.
   - **Saw:** The sampled comments, decisions, tests and tools are where the table says. The dev server does carry the live stream, so dropping that lesson is right. Every dropped lesson is listed as dropped.
   - **Verdict:** Proven
4. The pages get shorter altogether; words are not just moved to other pages.
   - **Did:** Counted words on main and on the branch.
   - **Saw:** Lessons pages went from 33,683 to 28,021 words, and all docs from 176,757 to 171,113.
   - **Verdict:** Proven
5. No rule about this is added to what agents read, and the places that tell them to write lessons are taken out.
   - **Did:** Read the changes to the skills, guides and templates and searched the source of each for 'lesson'.
   - **Saw:** Only removals of the request: the template ground rules, the factory skill, both how-to tables, the setup guide and the note put beside installed skills. No new rule. The template's lessons index still describes what a lessons page holds, as the folder keeps working for other projects.
   - **Verdict:** Proven
6. Links to the five pages lead to where the lesson went, run history is not rewritten, and no link leads to a page that is gone.
   - **Did:** Ran the knowledge base check and its tests, then put the old link check back and ran the tests again.
   - **Saw:** The knowledge base check holds with no broken links. Old run pages are unchanged. With the old code, the test 'a page of history may link to a page taken away since' fails.
   - **Verdict:** Proven
7. Each new check is shown to work: with the old mistake put back it fails, and its message is enough to correct it.
   - **Did:** Put back each old mistake in turn: the old link, file listing, package clean-up, size check and alsoChecks code, a type error in scripts/ and a stray record name. Then ran the matching test or check and restored the file.
   - **Saw:** Each one failed and all pass as built. The type error names the file and line. The record check says to ask the owning extension through a helper of its own.
   - **Verdict:** Proven
8. Upgrading a real older project takes the lessons request out of its ground rules and deletes nothing.
   - **Did:** Built a project from the released 0.16.7 example company and ground rules, added a lessons page of its own, ran software-factory upgrade twice and read the diff.
   - **Mocked:** The older project was made from the released 0.16.7 files; it is not a company's own project.
   - **Saw:** The upgrade said 'The agents' ground rules no longer ask for lessons pages.' The sentence now names only conventions, no file was deleted, and the lessons page stayed. The second run did not repeat the step. The same sentence is in releases 0.12.0 to 0.16.0.
   - **Verdict:** Proven
9. The lessons folder and the kits' lessons files keep working for the other pages and other projects; retrospectives still go to Signals.
   - **Did:** Checked the changed files and the upgraded project.
   - **Saw:** The kits' lessons files and the retrospective code are unchanged. The 45 other pages stay, and the upgraded project kept its lessons folder.
   - **Verdict:** Proven
10. Nothing changes in what people see.
   - **Did:** Read the changes to Kobble's page.
   - **Saw:** Only two code comments in the page changed.
   - **Verdict:** Proven
11. Try-out: three cards that opened one of these pages are rebuilt in part without them, and what Bolt gets wrong goes back to the table.
   - **Verdict:** Not proven: The builder used general Claude agents on parts of today's code, not Bolt. It picked cards whose run pages cite the lessons. My copy has only a made-up shop, so Bolt cannot rebuild Kobble's own cards here.
   - **Look at:** Whether Bolt repeats an old mistake now that the pages are gone
   - **Try it:** After merging, watch the next few cards Bolt builds on Kobble itself.
   - **Should see:** No card goes back or goes red for something one of the five removed pages warned about.
12. The full test suite passes.
   - **Verdict:** Not proven: I did not run the whole suite or see its output, as that is the factory's job. Type check, lint, format, the docs checks and the tests near the changes passed.
   - **Look at:** The full checks on the pull request
   - **Try it:** Open the pull request and look at its checks.
   - **Should see:** All checks are green.

## Feature check limited

Trying it with Bolt needs the factory building Kobble's own cards, which my copy cannot do, and the whole test suite is the factory's to run.

## Not checked

- I checked a sample of the table's rows against the code, not all 82.
- The knowledge base template's lessons index still says what a lessons page holds; you may want that gone when you decide about the other 45 pages.

## Next step

Nobody has watched Bolt work without the five pages. If something important was lost, a later card might repeat an old mistake, and the checks or your review would still catch it in the usual way.

<!-- software-factory:check {"promises":[{"promise":"The five most opened pages are worked in and taken away, about 5,400 words together.","verdict":"proven","did":"Compared the lessons folder on main and on the branch, and searched the repository outside the run history for the five page names.","saw":"The five pages are gone (5,494 words). No page outside the run history names them."},{"promise":"Every lesson of the five pages is a row in one table the owner sees in the pull request, with what it said and where it went.","verdict":"proven","did":"Counted the lessons on main's five pages and the rows in the table. Read the builder's text for the pull request (factory/runs/issue-994-built.md).","saw":"21, 19, 11, 16 and 15 lessons, with exactly as many rows each, 82 in all. The table and the count per destination are in the pull request text."},{"promise":"Each lesson went where the rules say, checked against the code first, and nothing true and useful is lost silently.","verdict":"proven","did":"Read all five old pages from main and checked a broad sample of rows against the code, tests, decisions and feature pages they name. Fetched the live stream through the page's dev server.","saw":"The sampled comments, decisions, tests and tools are where the table says. The dev server does carry the live stream, so dropping that lesson is right. Every dropped lesson is listed as dropped."},{"promise":"The pages get shorter altogether; words are not just moved to other pages.","verdict":"proven","did":"Counted words on main and on the branch.","saw":"Lessons pages went from 33,683 to 28,021 words, and all docs from 176,757 to 171,113."},{"promise":"No rule about this is added to what agents read, and the places that tell them to write lessons are taken out.","verdict":"proven","did":"Read the changes to the skills, guides and templates and searched the source of each for 'lesson'.","saw":"Only removals of the request: the template ground rules, the factory skill, both how-to tables, the setup guide and the note put beside installed skills. No new rule. The template's lessons index still describes what a lessons page holds, as the folder keeps working for other projects."},{"promise":"Links to the five pages lead to where the lesson went, run history is not rewritten, and no link leads to a page that is gone.","verdict":"proven","did":"Ran the knowledge base check and its tests, then put the old link check back and ran the tests again.","saw":"The knowledge base check holds with no broken links. Old run pages are unchanged. With the old code, the test 'a page of history may link to a page taken away since' fails."},{"promise":"Each new check is shown to work: with the old mistake put back it fails, and its message is enough to correct it.","verdict":"proven","did":"Put back each old mistake in turn: the old link, file listing, package clean-up, size check and alsoChecks code, a type error in scripts/ and a stray record name. Then ran the matching test or check and restored the file.","saw":"Each one failed and all pass as built. The type error names the file and line. The record check says to ask the owning extension through a helper of its own."},{"promise":"Upgrading a real older project takes the lessons request out of its ground rules and deletes nothing.","verdict":"proven","did":"Built a project from the released 0.16.7 example company and ground rules, added a lessons page of its own, ran software-factory upgrade twice and read the diff.","saw":"The upgrade said 'The agents' ground rules no longer ask for lessons pages.' The sentence now names only conventions, no file was deleted, and the lessons page stayed. The second run did not repeat the step. The same sentence is in releases 0.12.0 to 0.16.0.","mocked":"The older project was made from the released 0.16.7 files; it is not a company's own project.","doubts":[1]},{"promise":"The lessons folder and the kits' lessons files keep working for the other pages and other projects; retrospectives still go to Signals.","verdict":"proven","did":"Checked the changed files and the upgraded project.","saw":"The kits' lessons files and the retrospective code are unchanged. The 45 other pages stay, and the upgraded project kept its lessons folder."},{"promise":"Nothing changes in what people see.","verdict":"proven","did":"Read the changes to Kobble's page.","saw":"Only two code comments in the page changed."},{"promise":"Try-out: three cards that opened one of these pages are rebuilt in part without them, and what Bolt gets wrong goes back to the table.","verdict":"not-proven","why":"The builder used general Claude agents on parts of today's code, not Bolt. It picked cards whose run pages cite the lessons. My copy has only a made-up shop, so Bolt cannot rebuild Kobble's own cards here.","doubts":[2],"look_at":"Whether Bolt repeats an old mistake now that the pages are gone","try_it":"After merging, watch the next few cards Bolt builds on Kobble itself.","should_see":"No card goes back or goes red for something one of the five removed pages warned about."},{"promise":"The full test suite passes.","verdict":"not-proven","why":"I did not run the whole suite or see its output, as that is the factory's job. Type check, lint, format, the docs checks and the tests near the changes passed.","doubts":[3],"look_at":"The full checks on the pull request","try_it":"Open the pull request and look at its checks.","should_see":"All checks are green."}],"limited":"Trying it with Bolt needs the factory building Kobble's own cards, which my copy cannot do, and the whole test suite is the factory's to run.","not_checked":["I checked a sample of the table's rows against the code, not all 82.","The knowledge base template's lessons index still says what a lessons page holds; you may want that gone when you decide about the other 45 pages."],"next_step":{"answer":"safe","say":"Nobody has watched Bolt work without the five pages. If something important was lost, a later card might repeat an old mistake, and the checks or your review would still catch it in the usual way."}} -->

<!-- prettier-ignore-end -->
