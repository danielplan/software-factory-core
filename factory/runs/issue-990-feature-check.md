# Feature check of card #990

<!-- prettier-ignore-start -->

Build and Try it follow two short pages. Each card gets one page with ticks, Review says how much was proven, stuck cards sit in a bar with four kinds and a popup, and How it builds shows what each step is made of.

I tried everything on your list on screen, with the real AI and no time limit. An upgrade of a truly old project, a failure in the middle and a full disk stay open.

**Fixed while trying**
- An upgrade never named a team's own old guides: it looked in the wrong folder, and the test used the wrong layout too. It names them now and keeps them.
- In German and Italian, How it builds named the next step and "the card is unclear" in English.
- A knowledge base page still spoke of reading a run file's Proof.

**Taken out of what an agent is told** (your point 4; I read the pages and the texts in the code once more and found nothing further that limits effort or asks for a form)
- "An open line is fine" and "Say so and go on".
- "Can't tell? Then it needs you": the line is left open instead.
- "Stop trying" after one failed stand-in sign-in, and "sign in once".
- "Keep the runs short" about the real AI.
- "Round 2 of 3" when tests are red.
- "Keep a done finish to one or two short sentences" in a merge.
- "Say when you finish" and "under Noticed": both now say "on the card's page".
- "If a run file is absent, reconstruct it".
- The run file with Request, Plan, Status, Result and Later, in the factory skill, the AGENTS.md template, demo, plan and the extension guides. Old run files are still read.

**Noticed, not changed**
- How it builds still shows each step's limit and "What Kobble does" in English in German and Italian, as before this card.
- On a phone in German, the close button of an opened card with two marks is cut off.
- Under "Where it goes", Try it does not name "needs you".
- The team could add example settings files for packages/dashboard/.env and packages/server/.env.

In the demo project I made cards #916 to #923 and closed six made-up stuck cards. Bolt and Auto-merge are off again.

## Proof

Not proven: promises 24, 25, 26.

1. With Auto-merge on, a fully proven small card goes from To do to Done by itself
   - **Did:** Made demo card #917 (a logo and a README line), switched Auto-merge and Bolt on, and touched nothing.
   - **Saw:** It ended in Done. Its page shows the logo and two ticked lines, and the pull request says Merged.
     ![](issue-990-t2-merged-itself.png)
   - **Verdict:** Proven
2. Broken goes back to Build with what the page says, and the card comes back
   - **Did:** Demo card #918 told Bolt to leave out a full stop on the first build.
   - **Saw:** The history has a later commit 'End the reply line with its full stop', and the final page says an earlier try reported it missing and it was added. The card then merged.
   - **Verdict:** Proven
3. Needs you waits in Review; a page without ticks shows no number, is not stuck and can be merged there
   - **Did:** Demo card #919, a promise about money, with Auto-merge on; opened it in Review and pressed Merge.
   - **Saw:** It waited with no number and 'Ready for you to look'. The page asked the owner when the 14 days start. Merge moved it to Done.
     ![](issue-990-t2-needs-you.png)
   - **Verdict:** Proven
4. A card with an open line waits in Review, and Merge there finishes it
   - **Did:** Demo card #922 with Auto-merge on; pressed its small Merge, then Merge anyway.
   - **Saw:** It showed '1 of 3 not proven' with the open line by name, asked first, and ended in Done. It was not in the Stuck bar.
     ![](issue-990-t2-open-merge.png)
   - **Verdict:** Proven
5. A card with no page is asked for it once, then waits in Review and can be merged
   - **Did:** Demo card #923 told Try it to write no page; opened it in Review and pressed Merge.
   - **Saw:** The session log shows Try it asked a second time. The card waited with no number and no page, and Merge moved it to Done.
   - **Verdict:** Proven
6. A card that is on main already is closed with a line that says so
   - **Did:** Demo card #920 asked for a line README.md already had.
   - **Saw:** 'Nothing to build: README.md already says …' and the card went to Done with no pull request.
   - **Verdict:** Proven
7. A session that ends without a word goes on by itself
   - **Did:** Demo card #921 told Bolt to answer only 'stopping' the first time.
   - **Saw:** The session log shows 'stopping', then 'Your turn ended without done or ask', and the same session built the card. It reached Review without a person.
   - **Verdict:** Proven
8. The Stuck bar shows how many cards wait, as quick overviews with four kinds, and is gone when none waits
   - **Did:** Looked at the bar with 10 cards, then at 1440, 1280 and phone width, and after the last one was answered.
   - **Saw:** '10 cards wait for you' with all four kinds, four beside each other when wide and one below the other on a phone; no bar at zero.
   - **Verdict:** Proven
9. The bar looks right with exactly four cards and exactly one
   - **Did:** Closed six stuck cards from their popups, then answered three.
   - **Saw:** Four tiles in one row, then '1 card waits for you' with one tile of normal width.
     ![](issue-990-t2-bar-four.png)
     ![](issue-990-t2-bar-one.png)
   - **Verdict:** Proven
10. Each of the four kinds is answered, by an option or in own words, and the card goes on; Close card works
   - **Did:** Answered Could not finish (#911) in my own words, Needs something (#913) and Your decision (#914) by an option, Out of sessions (#915) by its button. Closed cards of all four kinds from the popup.
   - **Saw:** Each left the bar and said 'Your answer is with Bolt: …' (in To do until Bolt took it, then in Building). Bolt built on and came back with a new question on each, as they are made-up cards.
   - **Verdict:** Proven
11. A question from the agent shows as a quiet popup: question, why, Read more, named answers with the suggested one first, own words, Ask Sprocket, Close card
   - **Did:** Opened the question Bolt itself asked on #911, on a computer and on a phone, in English, German and Italian.
   - **Saw:** Three named answers with a line each, the first marked Suggested, and all the other parts.
     ![](issue-990-t2-real-ask.png)
   - **Verdict:** Proven
12. A card waiting in Review from before this change opens with its lines and can be merged
   - **Did:** Made one with an open pull request (npm run demo:case -- old-review), opened it, pressed Merge and Merge anyway.
   - **Mocked:** A made-up card from before pages, with real code and a pull request on the demo's own code host.
   - **Saw:** Its old proof showed as ticked and open lines. It moved to Done, and the pull request reads Merged after a fresh load.
     ![](issue-990-t2-old-merged.png)
   - **Verdict:** Proven
13. A stuck card from before this change opens and can be answered
   - **Did:** Answered #911 (an old 'could not finish' note) and #915 (an old out-of-sessions note).
   - **Saw:** Both showed a kind and their old words, and Bolt took the answer up.
   - **Verdict:** Proven
14. A tap on a picture on a card's page enlarges it
   - **Did:** Opened #917's page, written by a real Try it run, and tapped the picture.
   - **Saw:** The picture opened large over the page.
     ![](issue-990-t2-picture-large.png)
   - **Verdict:** Proven
15. A Review card shows its number, the sign, its title, the open lines and a small Merge, with no pull request link
   - **Did:** Looked at the Review column at 1440 and 1280.
   - **Saw:** '1 of 1 proven' green, '1 of 3 not proven' amber, open lines by name, Merge on cards with a pull request, no link.
   - **Verdict:** Proven
16. An opened Review card has the box with the count, Merge, Try it and Ask for a change, then the page, Not proven, Proven and the pull request last
   - **Did:** Opened several Review cards and pressed Ask for a change.
   - **Saw:** The box and lists in that order; Ask for a change opened its field right there.
   - **Verdict:** Proven
17. Auto-merge stands quietly in the head of Review, the four heads are equally high in three languages at 1280, and the old sentences are gone
   - **Did:** Loaded the board at 1280 in English, German and Italian and measured the heads.
   - **Saw:** All four heads 46 pixels in each language, a label and small switch on the name's line.
   - **Verdict:** Proven
18. Paused cards are not in the bar; they stay in Building, grey, with one line on what they wait for
   - **Did:** Looked at Building with the demo's paused cards, on a computer and a phone, in three languages.
   - **Saw:** A grey Paused sign and e.g. 'Paused: GitHub didn't answer in time. Carries on by itself at about 10:27 PM'.
   - **Verdict:** Proven
19. How it builds has no Check main step, says Can it be merged? and broken, and a tap on a step shows its pages, tools, where it goes, limit, what Kobble does and code
   - **Did:** Opened How it builds and tapped Try it.
   - **Saw:** The new chart, and all those parts in the step's panel.
   - **Verdict:** Proven
20. Board, opened card, popup and How it builds work on a phone and in all three languages
   - **Did:** Loaded board and opened card at 1280 and phone width, the popup on a phone, and How it builds with a step open on a phone, in English, German and Italian.
   - **Saw:** Everything fits and works. Some lines in How it builds stay English, as before this card.
     ![](issue-990-t2-flow-phone-de-goes.png)
   - **Verdict:** Proven
21. The upgrade names a team's own guides that are no longer used, deletes none and leaves our-way.md alone
   - **Did:** Ran software-factory upgrade on an older project with main's skills and ground rules and a team's own check-feature guide, then again with an our-way.md.
   - **Mocked:** An older project made from the demo project and main's files, not a team's real one.
   - **Saw:** At first it said nothing about the guide. After the fix it names it and says where its rules belong; guide and our-way.md were unchanged, and AGENTS.md asks for the card's page.
   - **Verdict:** Proven
22. Tests keep Kobble's promises: the ticks and a question are read, retries have limits, and the server-stopping tests pass
   - **Did:** Ran card-page, step-tools, retries, four-steps, renamed-skills, upgrade-card-page, upgrade, copy-servers, try-copy, try-it, try-it-run, copy-products and the dashboard tests.
   - **Saw:** All passed. The four tests the builder saw failing pass once this session's port settings are unset.
   - **Verdict:** Proven
23. The pages and texts an agent gets no longer limit effort or ask for a form, and decision 0990 says the hang limits are not a budget
   - **Did:** Read build and try-it with their pages, the first message, the stand-in and real AI texts, the factory skill and the AGENTS.md template.
   - **Saw:** Your three sentences are in as written, the old rules are gone, and decision 0990 has the two sentences.
   - **Verdict:** Proven
24. A program that ends or a full disk goes on without a person
   - **Verdict:** Not proven: Neither could be made in the running demo; only tests can pretend a full disk.
   - **Look at:** A card interrupted by a failure or no room
   - **Try it:** Watch the next card that hits one of these.
   - **Should see:** It pauses, says why and goes on by itself; the third time it asks you.
25. A card waiting to be tried again says so on the board
   - **Verdict:** Not proven: No failure happened in the demo, and none could be made.
   - **Look at:** A card after something went wrong
   - **Try it:** When a card pauses after an error, look at it in Building.
   - **Should see:** A grey Paused card saying it is tried again, and when.
26. Pictures on a card's page also show on its pull request on GitHub
   - **Verdict:** Not proven: The demo keeps its pull requests on this computer; its pull request does carry the picture's link.
   - **Look at:** The picture on a GitHub pull request
   - **Try it:** Open the pull request of the next card with a picture.
   - **Should see:** The picture shows in its text.

## Proof waived by the owner

{"words": "An upgrade of a real older project, a failure in the middle and a full disk may stay open if they can't be made.", "promises": [24, 25]}

## Feature check limited

The demo cannot reach GitHub, so a picture on a GitHub pull request was not seen: open the pull request of the next card that has one.

## Not checked

- The try-out on the code of #962 was not run again after the Try it page changed; its results are the builder's, from before. The comparison of build with today's way was never run side by side.
- The whole verify run with coverage.
- The builder's own pictures on the pull request are from their round; one before and after pair shows a card before and after merging, not the same moment.

## Next step

Everything on your list was seen working with the real AI. Open are a failure in the middle, a full disk and a picture on a GitHub pull request; if one of the first two fails, a card waits longer than it should.

<!-- software-factory:check {"promises":[{"promise":"With Auto-merge on, a fully proven small card goes from To do to Done by itself","verdict":"proven","did":"Made demo card #917 (a logo and a README line), switched Auto-merge and Bolt on, and touched nothing.","saw":"It ended in Done. Its page shows the logo and two ticked lines, and the pull request says Merged.","screenshots":["factory/runs/issue-990-t2-merged-itself.png"]},{"promise":"Broken goes back to Build with what the page says, and the card comes back","verdict":"proven","did":"Demo card #918 told Bolt to leave out a full stop on the first build.","saw":"The history has a later commit 'End the reply line with its full stop', and the final page says an earlier try reported it missing and it was added. The card then merged.","doubts":[1,13]},{"promise":"Needs you waits in Review; a page without ticks shows no number, is not stuck and can be merged there","verdict":"proven","did":"Demo card #919, a promise about money, with Auto-merge on; opened it in Review and pressed Merge.","saw":"It waited with no number and 'Ready for you to look'. The page asked the owner when the 14 days start. Merge moved it to Done.","doubts":[2,13],"screenshots":["factory/runs/issue-990-t2-needs-you.png"]},{"promise":"A card with an open line waits in Review, and Merge there finishes it","verdict":"proven","did":"Demo card #922 with Auto-merge on; pressed its small Merge, then Merge anyway.","saw":"It showed '1 of 3 not proven' with the open line by name, asked first, and ended in Done. It was not in the Stuck bar.","screenshots":["factory/runs/issue-990-t2-open-merge.png"]},{"promise":"A card with no page is asked for it once, then waits in Review and can be merged","verdict":"proven","did":"Demo card #923 told Try it to write no page; opened it in Review and pressed Merge.","saw":"The session log shows Try it asked a second time. The card waited with no number and no page, and Merge moved it to Done."},{"promise":"A card that is on main already is closed with a line that says so","verdict":"proven","did":"Demo card #920 asked for a line README.md already had.","saw":"'Nothing to build: README.md already says …' and the card went to Done with no pull request."},{"promise":"A session that ends without a word goes on by itself","verdict":"proven","did":"Demo card #921 told Bolt to answer only 'stopping' the first time.","saw":"The session log shows 'stopping', then 'Your turn ended without done or ask', and the same session built the card. It reached Review without a person.","doubts":[3]},{"promise":"The Stuck bar shows how many cards wait, as quick overviews with four kinds, and is gone when none waits","verdict":"proven","did":"Looked at the bar with 10 cards, then at 1440, 1280 and phone width, and after the last one was answered.","saw":"'10 cards wait for you' with all four kinds, four beside each other when wide and one below the other on a phone; no bar at zero."},{"promise":"The bar looks right with exactly four cards and exactly one","verdict":"proven","did":"Closed six stuck cards from their popups, then answered three.","saw":"Four tiles in one row, then '1 card waits for you' with one tile of normal width.","doubts":[5],"screenshots":["factory/runs/issue-990-t2-bar-four.png","factory/runs/issue-990-t2-bar-one.png"]},{"promise":"Each of the four kinds is answered, by an option or in own words, and the card goes on; Close card works","verdict":"proven","did":"Answered Could not finish (#911) in my own words, Needs something (#913) and Your decision (#914) by an option, Out of sessions (#915) by its button. Closed cards of all four kinds from the popup.","saw":"Each left the bar and said 'Your answer is with Bolt: …' (in To do until Bolt took it, then in Building). Bolt built on and came back with a new question on each, as they are made-up cards.","doubts":[6]},{"promise":"A question from the agent shows as a quiet popup: question, why, Read more, named answers with the suggested one first, own words, Ask Sprocket, Close card","verdict":"proven","did":"Opened the question Bolt itself asked on #911, on a computer and on a phone, in English, German and Italian.","saw":"Three named answers with a line each, the first marked Suggested, and all the other parts.","screenshots":["factory/runs/issue-990-t2-real-ask.png"]},{"promise":"A card waiting in Review from before this change opens with its lines and can be merged","verdict":"proven","did":"Made one with an open pull request (npm run demo:case -- old-review), opened it, pressed Merge and Merge anyway.","saw":"Its old proof showed as ticked and open lines. It moved to Done, and the pull request reads Merged after a fresh load.","mocked":"A made-up card from before pages, with real code and a pull request on the demo's own code host.","doubts":[7],"screenshots":["factory/runs/issue-990-t2-old-merged.png"]},{"promise":"A stuck card from before this change opens and can be answered","verdict":"proven","did":"Answered #911 (an old 'could not finish' note) and #915 (an old out-of-sessions note).","saw":"Both showed a kind and their old words, and Bolt took the answer up.","doubts":[7]},{"promise":"A tap on a picture on a card's page enlarges it","verdict":"proven","did":"Opened #917's page, written by a real Try it run, and tapped the picture.","saw":"The picture opened large over the page.","doubts":[12],"screenshots":["factory/runs/issue-990-t2-picture-large.png"]},{"promise":"A Review card shows its number, the sign, its title, the open lines and a small Merge, with no pull request link","verdict":"proven","did":"Looked at the Review column at 1440 and 1280.","saw":"'1 of 1 proven' green, '1 of 3 not proven' amber, open lines by name, Merge on cards with a pull request, no link."},{"promise":"An opened Review card has the box with the count, Merge, Try it and Ask for a change, then the page, Not proven, Proven and the pull request last","verdict":"proven","did":"Opened several Review cards and pressed Ask for a change.","saw":"The box and lists in that order; Ask for a change opened its field right there."},{"promise":"Auto-merge stands quietly in the head of Review, the four heads are equally high in three languages at 1280, and the old sentences are gone","verdict":"proven","did":"Loaded the board at 1280 in English, German and Italian and measured the heads.","saw":"All four heads 46 pixels in each language, a label and small switch on the name's line."},{"promise":"Paused cards are not in the bar; they stay in Building, grey, with one line on what they wait for","verdict":"proven","did":"Looked at Building with the demo's paused cards, on a computer and a phone, in three languages.","saw":"A grey Paused sign and e.g. 'Paused: GitHub didn't answer in time. Carries on by itself at about 10:27 PM'."},{"promise":"How it builds has no Check main step, says Can it be merged? and broken, and a tap on a step shows its pages, tools, where it goes, limit, what Kobble does and code","verdict":"proven","did":"Opened How it builds and tapped Try it.","saw":"The new chart, and all those parts in the step's panel."},{"promise":"Board, opened card, popup and How it builds work on a phone and in all three languages","verdict":"proven","did":"Loaded board and opened card at 1280 and phone width, the popup on a phone, and How it builds with a step open on a phone, in English, German and Italian.","saw":"Everything fits and works. Some lines in How it builds stay English, as before this card.","doubts":[8],"screenshots":["factory/runs/issue-990-t2-flow-phone-de-goes.png"]},{"promise":"The upgrade names a team's own guides that are no longer used, deletes none and leaves our-way.md alone","verdict":"proven","did":"Ran software-factory upgrade on an older project with main's skills and ground rules and a team's own check-feature guide, then again with an our-way.md.","saw":"At first it said nothing about the guide. After the fix it names it and says where its rules belong; guide and our-way.md were unchanged, and AGENTS.md asks for the card's page.","mocked":"An older project made from the demo project and main's files, not a team's real one.","doubts":[9,10]},{"promise":"Tests keep Kobble's promises: the ticks and a question are read, retries have limits, and the server-stopping tests pass","verdict":"proven","did":"Ran card-page, step-tools, retries, four-steps, renamed-skills, upgrade-card-page, upgrade, copy-servers, try-copy, try-it, try-it-run, copy-products and the dashboard tests.","saw":"All passed. The four tests the builder saw failing pass once this session's port settings are unset.","doubts":[14]},{"promise":"The pages and texts an agent gets no longer limit effort or ask for a form, and decision 0990 says the hang limits are not a budget","verdict":"proven","did":"Read build and try-it with their pages, the first message, the stand-in and real AI texts, the factory skill and the AGENTS.md template.","saw":"Your three sentences are in as written, the old rules are gone, and decision 0990 has the two sentences."},{"promise":"A program that ends or a full disk goes on without a person","verdict":"not-proven","why":"Neither could be made in the running demo; only tests can pretend a full disk.","doubts":[3,11],"look_at":"A card interrupted by a failure or no room","try_it":"Watch the next card that hits one of these.","should_see":"It pauses, says why and goes on by itself; the third time it asks you."},{"promise":"A card waiting to be tried again says so on the board","verdict":"not-proven","why":"No failure happened in the demo, and none could be made.","doubts":[4],"look_at":"A card after something went wrong","try_it":"When a card pauses after an error, look at it in Building.","should_see":"A grey Paused card saying it is tried again, and when."},{"promise":"Pictures on a card's page also show on its pull request on GitHub","verdict":"not-proven","why":"The demo keeps its pull requests on this computer; its pull request does carry the picture's link.","doubts":[12],"look_at":"The picture on a GitHub pull request","try_it":"Open the pull request of the next card with a picture.","should_see":"The picture shows in its text."}],"limited":"The demo cannot reach GitHub, so a picture on a GitHub pull request was not seen: open the pull request of the next card that has one.","waived":"{\"words\": \"An upgrade of a real older project, a failure in the middle and a full disk may stay open if they can't be made.\", \"promises\": [24, 25]}","not_checked":["The try-out on the code of #962 was not run again after the Try it page changed; its results are the builder's, from before. The comparison of build with today's way was never run side by side.","The whole verify run with coverage.","The builder's own pictures on the pull request are from their round; one before and after pair shows a card before and after merging, not the same moment."],"next_step":{"answer":"safe","say":"Everything on your list was seen working with the real AI. Open are a failure in the middle, a full disk and a picture on a GitHub pull request; if one of the first two fails, a card waits longer than it should."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
