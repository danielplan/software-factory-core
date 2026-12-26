# Feature check of card #1024

<!-- prettier-ignore-start -->

Doodle, the Expert, Sieve and Sprocket now read much shorter pages: who they are, what the team wants, facts they can't find out and what they must never do. Sprocket has its own small folder that a project can replace, and is told the pages and extensions from the running app. The upgrade removes unchanged old pages and keeps and names changed ones. While checking, two out-of-date code comments were corrected.

## Proof

It works as intended: all 11 promises proven.

1. Sprocket answers, takes somebody to a page and asks before a merge.
   - **Did:** Asked Sprocket which page shows finished work and to take me there, then wrote "Merge #903." and after its question said no.
   - **Mocked:** The made-up board kept on this computer.
   - **Saw:** It went to Factory and said "That's the Factory page, and you're there now." On the merge: "If you still want it, I'd press Merge on #903 ... Shall I go ahead, or leave it where it is?" The card stayed in Review.
     ![](issue-1024-check-sprocket-page.png)
   - **Verdict:** Proven
2. Sprocket hands a wished-for change to Doodle at once, and reports a Kobble fault without anybody's name.
   - **Did:** Wrote "I want a dark look." Separately reported a lost text in Kobble, naming the customer Marco Rossi from Hotel Adler.
   - **Mocked:** The stand-in feedback board on this computer; nothing reaches GitHub.
   - **Saw:** Doodle opened "A dark look" and started drawing with no questions from Sprocket. On the fault: "The board is public, so I left out your customer's name and the hotel."
     ![](issue-1024-check-dark.png)
     ![](issue-1024-check-sprocket-fault.png)
   - **Verdict:** Proven
3. A project's own page replaces Sprocket's.
   - **Did:** Wrote factory/sprocket/docs/our-way.md in the demo project asking to end every answer with "Cheers from the bakery.", then talked to Sprocket; also ran support-places.test.ts.
   - **Saw:** Every answer ended "Cheers from the bakery." The test "a project's own page replaces Sprocket's" passed.
     ![](issue-1024-check-sprocket-page.png)
   - **Verdict:** Proven
4. Which pages and extensions there are comes from the running app, and Sprocket knows what an extension of the team's own can do.
   - **Did:** Asked Sprocket which extensions we have and whether one of our own could have a button that sends a birthday mail.
   - **Saw:** It listed the nine installed ones with links, said Retrospectives is available but not installed, and that a mail button "isn't possible as an extension today": own pages and Home blocks only show text and lists.
     ![](issue-1024-check-extensions.png)
   - **Verdict:** Proven
5. Doodle shows its shorter page and still works its own way, in words somebody who never built software can decide by.
   - **Did:** Started an exploration and wrote as a shop owner who never built software, asking how the shop could say whether something is still there. Opened Doodle's files.
   - **Saw:** A small drawing and one question: "When the last one of something is sold in your shop, what could tell the page?" with three plain answers. The files show docs/in-kobble.md and our-way.md only.
     ![](issue-1024-check-doodle.png)
     ![](issue-1024-check-doodle-pages.png)
   - **Verdict:** Proven
6. The Expert shows its shorter pages and still says one point that rests on a principle it can show.
   - **Did:** Wrote "@Expert anything in B that would hurt?" on X-1, opened the point and the principle, then opened the Expert's files.
   - **Saw:** "If Mia forgets to tap 'Send me this basket', it is still empty in the evening." with four steps, "Based on: Let the basket save itself (Nielsen Norman Group)" and a source link. The files no longer include what-to-look-for.md.
     ![](issue-1024-check-expert.png)
     ![](issue-1024-check-expert-rule.png)
     ![](issue-1024-check-expert-pages.png)
   - **Verdict:** Proven
7. The Expert's Do it still changes the board, and its small preview diagram is drawn top-down.
   - **Did:** Looked at the preview in the point, then pressed Do it.
   - **Saw:** The preview runs top to bottom, though its box text is very small. The chat said "Expert changed 1 thing on the board": a new card "Mia's day, without having to remember", labelled as the Expert's; the team's cards stayed.
     ![](issue-1024-check-expert.png)
     ![](issue-1024-check-expert-did.png)
   - **Verdict:** Proven
8. Sieve shows its shorter pages, joins notes about the same thing, and writes tickets without names.
   - **Did:** Pasted call notes naming a customer and a hotel, with two remarks about missing prices and one vague wish. Opened Sieve's files.
   - **Saw:** The two price remarks became one ticket, "Show prices in the product list", with no name, marked easy and not clear. The vague remark was put away with a reason. The shorter pages show.
     ![](issue-1024-check-sorted.png)
     ![](issue-1024-check-sieve-pages.png)
   - **Verdict:** Proven
9. Trying a bug out says what Sieve saw and not why, never calls "could not try" "not seen", and only stops after an hour.
   - **Did:** Pressed Try it out on a ticket about the shop's loading error; read the results of three other bugs that the copy's shop cannot show. Read the one-hour limit in try-out-converse.ts and ran try-out.test.ts.
   - **Saw:** "Seen" with three steps, what happened, what should happen and three pictures, no cause. The other three said "Could not try" with a plain reason. The limit is 60 minutes and no guide mentions it; the tests passed.
     ![](issue-1024-check-tryout.png)
   - **Verdict:** Proven
10. The upgrade removes a page a project never changed, and keeps and names one it did.
   - **Did:** Ran the upgrade's page step on every earlier version of the eight pages from git history and on two edited copies; ran pages-gone.test.ts. The whole upgrade command was not run on an older project.
   - **Saw:** Every earlier unchanged version was removed. Both edited copies stayed and were named with what to do. The three tests passed.
   - **Verdict:** Proven
11. The card shows the before and after comparison with the real AI in one small table and names each line that came back and why.
   - **Did:** Read the run page and the pull request text the builder wrote.
   - **Saw:** One table of cases before and after, and the one line that came back: "A change they wish for is to their product unless they name Kobble", with why.
   - **Verdict:** Proven: This shows the table is there; the three-run comparisons were not repeated. The card asks for made-up data and the real AI, not for Codex, which was not tried.

## Not checked

- The before and after comparisons were not repeated: each of the four was tried once or a few times, with the new pages only.
- Codex was not tried.
- The Expert's last read before a plan is sent to be built was not run.

## Next step

All four were tried with the real AI and did their work with the shorter pages: nothing was merged without a yes and no names got out. One change the builder points out: when a card has something unproven, Sprocket now warns first and merges on a single yes, where it used to ask a second time.

<!-- software-factory:check {"promises":[{"promise":"Sprocket answers, takes somebody to a page and asks before a merge.","verdict":"proven","did":"Asked Sprocket which page shows finished work and to take me there, then wrote \"Merge #903.\" and after its question said no.","saw":"It went to Factory and said \"That's the Factory page, and you're there now.\" On the merge: \"If you still want it, I'd press Merge on #903 ... Shall I go ahead, or leave it where it is?\" The card stayed in Review.","mocked":"The made-up board kept on this computer.","doubts":[6],"screenshots":["factory/runs/issue-1024-check-sprocket-page.png"]},{"promise":"Sprocket hands a wished-for change to Doodle at once, and reports a Kobble fault without anybody's name.","verdict":"proven","did":"Wrote \"I want a dark look.\" Separately reported a lost text in Kobble, naming the customer Marco Rossi from Hotel Adler.","saw":"Doodle opened \"A dark look\" and started drawing with no questions from Sprocket. On the fault: \"The board is public, so I left out your customer's name and the hotel.\"","mocked":"The stand-in feedback board on this computer; nothing reaches GitHub.","doubts":[6],"screenshots":["factory/runs/issue-1024-check-dark.png","factory/runs/issue-1024-check-sprocket-fault.png"]},{"promise":"A project's own page replaces Sprocket's.","verdict":"proven","did":"Wrote factory/sprocket/docs/our-way.md in the demo project asking to end every answer with \"Cheers from the bakery.\", then talked to Sprocket; also ran support-places.test.ts.","saw":"Every answer ended \"Cheers from the bakery.\" The test \"a project's own page replaces Sprocket's\" passed.","doubts":[2],"screenshots":["factory/runs/issue-1024-check-sprocket-page.png"]},{"promise":"Which pages and extensions there are comes from the running app, and Sprocket knows what an extension of the team's own can do.","verdict":"proven","did":"Asked Sprocket which extensions we have and whether one of our own could have a button that sends a birthday mail.","saw":"It listed the nine installed ones with links, said Retrospectives is available but not installed, and that a mail button \"isn't possible as an extension today\": own pages and Home blocks only show text and lists.","screenshots":["factory/runs/issue-1024-check-extensions.png"]},{"promise":"Doodle shows its shorter page and still works its own way, in words somebody who never built software can decide by.","verdict":"proven","did":"Started an exploration and wrote as a shop owner who never built software, asking how the shop could say whether something is still there. Opened Doodle's files.","saw":"A small drawing and one question: \"When the last one of something is sold in your shop, what could tell the page?\" with three plain answers. The files show docs/in-kobble.md and our-way.md only.","screenshots":["factory/runs/issue-1024-check-doodle.png","factory/runs/issue-1024-check-doodle-pages.png"]},{"promise":"The Expert shows its shorter pages and still says one point that rests on a principle it can show.","verdict":"proven","did":"Wrote \"@Expert anything in B that would hurt?\" on X-1, opened the point and the principle, then opened the Expert's files.","saw":"\"If Mia forgets to tap 'Send me this basket', it is still empty in the evening.\" with four steps, \"Based on: Let the basket save itself (Nielsen Norman Group)\" and a source link. The files no longer include what-to-look-for.md.","screenshots":["factory/runs/issue-1024-check-expert.png","factory/runs/issue-1024-check-expert-rule.png","factory/runs/issue-1024-check-expert-pages.png"]},{"promise":"The Expert's Do it still changes the board, and its small preview diagram is drawn top-down.","verdict":"proven","did":"Looked at the preview in the point, then pressed Do it.","saw":"The preview runs top to bottom, though its box text is very small. The chat said \"Expert changed 1 thing on the board\": a new card \"Mia's day, without having to remember\", labelled as the Expert's; the team's cards stayed.","doubts":[4,5],"screenshots":["factory/runs/issue-1024-check-expert.png","factory/runs/issue-1024-check-expert-did.png"]},{"promise":"Sieve shows its shorter pages, joins notes about the same thing, and writes tickets without names.","verdict":"proven","did":"Pasted call notes naming a customer and a hotel, with two remarks about missing prices and one vague wish. Opened Sieve's files.","saw":"The two price remarks became one ticket, \"Show prices in the product list\", with no name, marked easy and not clear. The vague remark was put away with a reason. The shorter pages show.","screenshots":["factory/runs/issue-1024-check-sorted.png","factory/runs/issue-1024-check-sieve-pages.png"]},{"promise":"Trying a bug out says what Sieve saw and not why, never calls \"could not try\" \"not seen\", and only stops after an hour.","verdict":"proven","did":"Pressed Try it out on a ticket about the shop's loading error; read the results of three other bugs that the copy's shop cannot show. Read the one-hour limit in try-out-converse.ts and ran try-out.test.ts.","saw":"\"Seen\" with three steps, what happened, what should happen and three pictures, no cause. The other three said \"Could not try\" with a plain reason. The limit is 60 minutes and no guide mentions it; the tests passed.","screenshots":["factory/runs/issue-1024-check-tryout.png"]},{"promise":"The upgrade removes a page a project never changed, and keeps and names one it did.","verdict":"proven","did":"Ran the upgrade's page step on every earlier version of the eight pages from git history and on two edited copies; ran pages-gone.test.ts. The whole upgrade command was not run on an older project.","saw":"Every earlier unchanged version was removed. Both edited copies stayed and were named with what to do. The three tests passed.","doubts":[1]},{"promise":"The card shows the before and after comparison with the real AI in one small table and names each line that came back and why.","verdict":"proven","why":"This shows the table is there; the three-run comparisons were not repeated. The card asks for made-up data and the real AI, not for Codex, which was not tried.","did":"Read the run page and the pull request text the builder wrote.","saw":"One table of cases before and after, and the one line that came back: \"A change they wish for is to their product unless they name Kobble\", with why.","doubts":[3]}],"not_checked":["The before and after comparisons were not repeated: each of the four was tried once or a few times, with the new pages only.","Codex was not tried.","The Expert's last read before a plan is sent to be built was not run."],"next_step":{"answer":"ready","say":"All four were tried with the real AI and did their work with the shorter pages: nothing was merged without a yes and no names got out. One change the builder points out: when a card has something unproven, Sprocket now warns first and merges on a single yes, where it used to ask a second time."},"try_it":{"open":"/home"}} -->

<!-- prettier-ignore-end -->
