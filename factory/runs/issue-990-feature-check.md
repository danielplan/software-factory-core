# Feature check of card #990

<!-- prettier-ignore-start -->

Build and Try it now follow two short pages. Each card gets one page with ticks. Review shows how much was proven, stuck cards sit in a bar with four kinds and a popup, and How it builds shows what each step is made of.

I checked it in the demo project with the real AI and fixed four things:
- A card could merge itself on ticks Build wrote, when Try it wrote no page. It now waits in Review.
- A Done card's opened panel had lost its page.
- Paused cards were amber and did not say what they wait for.
- The sign on a Review card was not on its number row.

In the demo project I made #916 (merged) and #917 (waits in Review), closed #54, and moved #48, #49 and #56 to Backlog. Bolt and Auto-merge are off again.

Noticed:
- How it builds does not name "needs you" under where Try it goes.
- An answered card stands in To do until Bolt takes it, not in Building, and still says "Hint sent".
- Old out-of-sessions questions say "Continue" while the button says "Let it try again".
- The Factory page took several seconds to show its cards, and cards moved from the command line appeared only after its refresh button.
- Please add example settings files for packages/dashboard/.env and packages/server/.env.

## Proof

Not proven: promises 6, 10, 13, 15, 17, 18, 20, 22, 23.

1. Broken goes back to Build with what the page says, and the card comes back
   - **Did:** Made demo card #916, asking the real AI to leave out a full stop first; switched Bolt on.
   - **Saw:** The run shows Try it failed (the page said the line needs a full stop), then Build added it, all tests ran, and Try it passed.
   - **Verdict:** Proven
2. Needs you waits in Review; a page without ticks shows no number, is not stuck and can be merged there
   - **Did:** Same card #916 with Auto-merge on; opened it in Review and pressed Merge.
   - **Saw:** It waited in Review with no sign, the box said Ready for you to look, the page was shown, and Merge moved it to Done with the pull request Merged.
     ![](issue-990-check-opened916.png)
   - **Verdict:** Proven
3. A session that ends without a word goes on by itself
   - **Did:** Demo card #917 told the real AI to answer only 'stopping' the first time.
   - **Saw:** The session transcript shows 'stopping', then 'Your turn ended without done or ask' and the same session finished the work. The card reached Review without a person.
   - **Verdict:** Proven
4. A card with an open line waits in Review with Merge there; it is not stuck
   - **Did:** Opened #917 in Review.
   - **Saw:** '1 of 2 not proven', the open line by name, Merge, Try it and Ask for a change; it was not in the Stuck bar.
     ![](issue-990-check-silent-card.png)
   - **Verdict:** Proven
5. A card whose Try it wrote no page is never merged on ticks it did not write
   - **Did:** Added a test in four-steps.test.ts: Build leaves a ticked page, Try it says works without writing one. It failed (card Done) before my fix.
   - **Saw:** With the fix the card ends in Review; the file's tests pass.
   - **Verdict:** Proven
6. With Auto-merge on, a fully proven card goes from To do to Done by itself
   - **Verdict:** Not proven: I did not see one in this check; the test 'everything proven: merged, Done' passes, and the builder reports seeing it.
   - **Look at:** A small card with every line ticked
   - **Try it:** Switch Auto-merge and Bolt on and move a tiny card to To do.
   - **Should see:** It ends in Done without you pressing anything.
7. A Review card shows its number, the sign, its title, the open lines and a small Merge, with no pull request link
   - **Did:** Looked at the Review column at 1440 and in German and Italian.
   - **Saw:** '1 of 10 not proven' amber and '1 of 1 proven' green on the number row, open lines by name, Merge on cards with a pull request.
     ![](issue-990-check-fixed-board.png)
   - **Verdict:** Proven
8. Auto-merge stands quietly in the head of Review, the four heads are equally high in three languages at 1280, and the two old sentences are gone
   - **Did:** Looked at the board at 1440, and at 1280 in German and Italian.
   - **Saw:** Label and small switch on the name's line, first cards aligned, no sentences above the columns.
     ![](issue-990-check-board-1440.png)
     ![](issue-990-check-de-1280.png)
     ![](issue-990-check-it-1280.png)
   - **Verdict:** Proven
9. The Stuck bar shows the number of waiting cards, a grid of four kinds wide and one column on a phone
   - **Did:** Switched Bolt on; looked at 1440, 1280 and 390 wide.
   - **Saw:** '9 cards wait for you', tiles with kind, age and title, all four kinds.
     ![](issue-990-check-board-1440.png)
   - **Verdict:** Proven
10. The bar looks right with exactly one and four cards
   - **Verdict:** Not proven: Only 9 and 10 cards were seen.
   - **Look at:** The bar with few cards
   - **Try it:** Answer or close stuck cards until four, then one, are left.
   - **Should see:** Tiles in one row, no stretched or broken layout.
11. The popup is quiet, with question, why, Read more, named answers with the suggested one first, a field for own words, Ask Sprocket and Close card
   - **Did:** Opened popups of several kinds in English, German and Italian, also on a phone.
   - **Saw:** All parts as described; 'Suggested' highlighted on the first answer.
     ![](issue-990-check-it-phone-popup.png)
     ![](issue-990-check-popup-oos.png)
   - **Verdict:** Proven
12. Out of sessions can be answered and a Could not finish card closed; the card leaves the bar and says the answer is with Bolt
   - **Did:** Closed #54 with Close card, then Not needed; pressed Let it try again on #56.
   - **Saw:** #54 went to Done; #56 left the bar and showed 'Your answer is with Bolt: Carry on where you stopped.' in To do.
     ![](issue-990-check-close-card.png)
     ![](issue-990-check-answered.png)
   - **Verdict:** Proven
13. Each of the four kinds is answered by an option and in own words, Could not finish too, and the card goes on
   - **Verdict:** Not proven: I answered only an Out of sessions card by its button and closed a Could not finish card; I did not send an answer on a Could not finish card or any own words.
   - **Look at:** Answering a red Could not finish card
   - **Try it:** Open a stuck card, type a few words and press Send answer.
   - **Should see:** The card leaves the bar and Bolt takes it up.
14. A stuck card from before this change opens and can be answered
   - **Did:** Opened the old-format cards #54 and #56; answered #56.
   - **Saw:** Both showed a kind and their old question; the answer was taken.
     ![](issue-990-check-popup-oos.png)
   - **Verdict:** Proven
15. A Review card from before this change opens with its lines and can be merged
   - **Verdict:** Not proven: The demo's old cards have no pull request.
   - **Look at:** An older card waiting in Review
   - **Try it:** Open it and press Merge.
   - **Should see:** Its text or ticked lines, and it moves to Done.
16. Paused cards are not in the bar; they stay in Building, grey, with one line on what they wait for
   - **Did:** Looked at Building with the demo's paused cards, after my fix.
   - **Saw:** Grey Paused sign and e.g. 'Paused: GitHub didn't answer in time. Carries on by itself at about 08:23 PM'.
     ![](issue-990-check-fixed-board.png)
   - **Verdict:** Proven
17. A card waiting to be tried again says so on the board
   - **Verdict:** Not proven: No failure happened in the demo.
   - **Look at:** A card after something went wrong
   - **Try it:** When a card pauses after an error, look at it in Building.
   - **Should see:** A grey Paused card saying what it waits for, going on by itself.
18. A killed program or a full disk goes on without a person
   - **Verdict:** Not proven: Neither could be made in the running demo; the retry and disk-wait tests pass.
   - **Look at:** A card interrupted by a program ending or no room
   - **Try it:** Watch the next card that hits one of these.
   - **Should see:** It pauses, says why and goes on by itself; the third time it asks you.
19. An opened Review card has the box with the count, Merge, Try it and Ask for a change, then the page, Not proven and Proven, and the pull request last
   - **Did:** Opened #901 and #917, tapped an open line; opened the Done card #916.
   - **Saw:** The box and lists in that order, the line's explanation unfolded; the Done card shows its page after my fix.
     ![](issue-990-check-opened901.png)
     ![](issue-990-check-done916.png)
   - **Verdict:** Proven
20. A tap enlarges a picture on a card's page
   - **Verdict:** Not proven: None of the pages I opened had a picture.
   - **Look at:** A page with pictures
   - **Try it:** Open such a card in Review and tap a picture.
   - **Should see:** The picture large, closing on a tap.
21. How it builds has no Check main step, says Can it be merged? and broken, and a tap on a step shows its pages, tools, where it goes, limit, what Kobble does and code
   - **Did:** Opened How it builds, tapped Try it, then SKILL.md.
   - **Saw:** The new chart, and the real page's text with tools, limit and code files.
     ![](issue-990-check-flow-tryit.png)
   - **Verdict:** Proven
22. Board, opened card and How it builds work at every width in all three languages
   - **Verdict:** Not proven: Seen: English at 1440 and an opened card on a phone, German and Italian at 1280, Italian on a phone. Not How it builds in German, Italian or on a phone.
   - **Look at:** How it builds on a phone and in another language
   - **Try it:** Open How it builds on a narrow window in German.
   - **Should see:** Readable words, nothing cut off.
23. The upgrade names a project's changed guides that are no longer used and deletes none
   - **Verdict:** Not proven: The test in renamed-skills.test.ts passes, but no real older project was upgraded.
   - **Look at:** An upgrade of a project with its own guides
   - **Try it:** Run the upgrade on such a project.
   - **Should see:** A line per unused guide pointing to our-way.md, the folders still there.

## Feature check limited

Some states could not be made or were not reached in the time: a program killed, a full disk, a card waiting to be tried again, one or four stuck cards, merging an old Review card (the demo's have no pull request), some sizes and languages, and an upgrade of a real older project.

## Not checked

- The try-out on the code of #962 was not run again; its results are the builder's.
- The whole verify run with coverage.

## Next step

The main ways work with the real AI. Try an automatic merge of a small card before merging this, since it changes how every card is built.

<!-- software-factory:check {"promises":[{"promise":"Broken goes back to Build with what the page says, and the card comes back","verdict":"proven","did":"Made demo card #916, asking the real AI to leave out a full stop first; switched Bolt on.","saw":"The run shows Try it failed (the page said the line needs a full stop), then Build added it, all tests ran, and Try it passed.","doubts":[1]},{"promise":"Needs you waits in Review; a page without ticks shows no number, is not stuck and can be merged there","verdict":"proven","did":"Same card #916 with Auto-merge on; opened it in Review and pressed Merge.","saw":"It waited in Review with no sign, the box said Ready for you to look, the page was shown, and Merge moved it to Done with the pull request Merged.","doubts":[2],"screenshots":["factory/runs/issue-990-check-opened916.png"]},{"promise":"A session that ends without a word goes on by itself","verdict":"proven","did":"Demo card #917 told the real AI to answer only 'stopping' the first time.","saw":"The session transcript shows 'stopping', then 'Your turn ended without done or ask' and the same session finished the work. The card reached Review without a person."},{"promise":"A card with an open line waits in Review with Merge there; it is not stuck","verdict":"proven","did":"Opened #917 in Review.","saw":"'1 of 2 not proven', the open line by name, Merge, Try it and Ask for a change; it was not in the Stuck bar.","screenshots":["factory/runs/issue-990-check-silent-card.png"]},{"promise":"A card whose Try it wrote no page is never merged on ticks it did not write","verdict":"proven","did":"Added a test in four-steps.test.ts: Build leaves a ticked page, Try it says works without writing one. It failed (card Done) before my fix.","saw":"With the fix the card ends in Review; the file's tests pass."},{"promise":"With Auto-merge on, a fully proven card goes from To do to Done by itself","verdict":"not-proven","why":"I did not see one in this check; the test 'everything proven: merged, Done' passes, and the builder reports seeing it.","look_at":"A small card with every line ticked","try_it":"Switch Auto-merge and Bolt on and move a tiny card to To do.","should_see":"It ends in Done without you pressing anything."},{"promise":"A Review card shows its number, the sign, its title, the open lines and a small Merge, with no pull request link","verdict":"proven","did":"Looked at the Review column at 1440 and in German and Italian.","saw":"'1 of 10 not proven' amber and '1 of 1 proven' green on the number row, open lines by name, Merge on cards with a pull request.","screenshots":["factory/runs/issue-990-check-fixed-board.png"]},{"promise":"Auto-merge stands quietly in the head of Review, the four heads are equally high in three languages at 1280, and the two old sentences are gone","verdict":"proven","did":"Looked at the board at 1440, and at 1280 in German and Italian.","saw":"Label and small switch on the name's line, first cards aligned, no sentences above the columns.","screenshots":["factory/runs/issue-990-check-board-1440.png","factory/runs/issue-990-check-de-1280.png","factory/runs/issue-990-check-it-1280.png"]},{"promise":"The Stuck bar shows the number of waiting cards, a grid of four kinds wide and one column on a phone","verdict":"proven","did":"Switched Bolt on; looked at 1440, 1280 and 390 wide.","saw":"'9 cards wait for you', tiles with kind, age and title, all four kinds.","screenshots":["factory/runs/issue-990-check-board-1440.png"]},{"promise":"The bar looks right with exactly one and four cards","verdict":"not-proven","why":"Only 9 and 10 cards were seen.","doubts":[5],"look_at":"The bar with few cards","try_it":"Answer or close stuck cards until four, then one, are left.","should_see":"Tiles in one row, no stretched or broken layout."},{"promise":"The popup is quiet, with question, why, Read more, named answers with the suggested one first, a field for own words, Ask Sprocket and Close card","verdict":"proven","did":"Opened popups of several kinds in English, German and Italian, also on a phone.","saw":"All parts as described; 'Suggested' highlighted on the first answer.","screenshots":["factory/runs/issue-990-check-it-phone-popup.png","factory/runs/issue-990-check-popup-oos.png"]},{"promise":"Out of sessions can be answered and a Could not finish card closed; the card leaves the bar and says the answer is with Bolt","verdict":"proven","did":"Closed #54 with Close card, then Not needed; pressed Let it try again on #56.","saw":"#54 went to Done; #56 left the bar and showed 'Your answer is with Bolt: Carry on where you stopped.' in To do.","screenshots":["factory/runs/issue-990-check-close-card.png","factory/runs/issue-990-check-answered.png"]},{"promise":"Each of the four kinds is answered by an option and in own words, Could not finish too, and the card goes on","verdict":"not-proven","why":"I answered only an Out of sessions card by its button and closed a Could not finish card; I did not send an answer on a Could not finish card or any own words.","doubts":[6],"look_at":"Answering a red Could not finish card","try_it":"Open a stuck card, type a few words and press Send answer.","should_see":"The card leaves the bar and Bolt takes it up."},{"promise":"A stuck card from before this change opens and can be answered","verdict":"proven","did":"Opened the old-format cards #54 and #56; answered #56.","saw":"Both showed a kind and their old question; the answer was taken.","doubts":[7],"screenshots":["factory/runs/issue-990-check-popup-oos.png"]},{"promise":"A Review card from before this change opens with its lines and can be merged","verdict":"not-proven","why":"The demo's old cards have no pull request.","doubts":[7],"look_at":"An older card waiting in Review","try_it":"Open it and press Merge.","should_see":"Its text or ticked lines, and it moves to Done."},{"promise":"Paused cards are not in the bar; they stay in Building, grey, with one line on what they wait for","verdict":"proven","did":"Looked at Building with the demo's paused cards, after my fix.","saw":"Grey Paused sign and e.g. 'Paused: GitHub didn't answer in time. Carries on by itself at about 08:23 PM'.","screenshots":["factory/runs/issue-990-check-fixed-board.png"]},{"promise":"A card waiting to be tried again says so on the board","verdict":"not-proven","why":"No failure happened in the demo.","doubts":[4],"look_at":"A card after something went wrong","try_it":"When a card pauses after an error, look at it in Building.","should_see":"A grey Paused card saying what it waits for, going on by itself."},{"promise":"A killed program or a full disk goes on without a person","verdict":"not-proven","why":"Neither could be made in the running demo; the retry and disk-wait tests pass.","doubts":[3],"look_at":"A card interrupted by a program ending or no room","try_it":"Watch the next card that hits one of these.","should_see":"It pauses, says why and goes on by itself; the third time it asks you."},{"promise":"An opened Review card has the box with the count, Merge, Try it and Ask for a change, then the page, Not proven and Proven, and the pull request last","verdict":"proven","did":"Opened #901 and #917, tapped an open line; opened the Done card #916.","saw":"The box and lists in that order, the line's explanation unfolded; the Done card shows its page after my fix.","screenshots":["factory/runs/issue-990-check-opened901.png","factory/runs/issue-990-check-done916.png"]},{"promise":"A tap enlarges a picture on a card's page","verdict":"not-proven","why":"None of the pages I opened had a picture.","look_at":"A page with pictures","try_it":"Open such a card in Review and tap a picture.","should_see":"The picture large, closing on a tap."},{"promise":"How it builds has no Check main step, says Can it be merged? and broken, and a tap on a step shows its pages, tools, where it goes, limit, what Kobble does and code","verdict":"proven","did":"Opened How it builds, tapped Try it, then SKILL.md.","saw":"The new chart, and the real page's text with tools, limit and code files.","screenshots":["factory/runs/issue-990-check-flow-tryit.png"]},{"promise":"Board, opened card and How it builds work at every width in all three languages","verdict":"not-proven","why":"Seen: English at 1440 and an opened card on a phone, German and Italian at 1280, Italian on a phone. Not How it builds in German, Italian or on a phone.","doubts":[8],"look_at":"How it builds on a phone and in another language","try_it":"Open How it builds on a narrow window in German.","should_see":"Readable words, nothing cut off."},{"promise":"The upgrade names a project's changed guides that are no longer used and deletes none","verdict":"not-proven","why":"The test in renamed-skills.test.ts passes, but no real older project was upgraded.","doubts":[9],"look_at":"An upgrade of a project with its own guides","try_it":"Run the upgrade on such a project.","should_see":"A line per unused guide pointing to our-way.md, the folders still there."}],"limited":"Some states could not be made or were not reached in the time: a program killed, a full disk, a card waiting to be tried again, one or four stuck cards, merging an old Review card (the demo's have no pull request), some sizes and languages, and an upgrade of a real older project.","not_checked":["The try-out on the code of #962 was not run again; its results are the builder's.","The whole verify run with coverage."],"next_step":{"answer":"try-first","say":"The main ways work with the real AI. Try an automatic merge of a small card before merging this, since it changes how every card is built."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
