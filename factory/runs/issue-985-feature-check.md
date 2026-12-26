# Feature check of card #985

<!-- prettier-ignore-start -->

Explore is now one open talk. Doodle draws free cards, the plan writes itself, the Expert reads it once on sending, and a team can change how Doodle works by writing in its files.

Your three tries all work by hand: a card's earlier version, typing in the plan, and adding a picture (pictures below).

Fixed in this round: a talk that was already under way ignored a line newly written in `our-way.md` (seen twice). Your own pages now go along with every message to Doodle, and the same talk then followed the line.

Demo project: I made two explorations (X-7, X-9) and moved #49 to To do with a question's answer.

Noticed: a picture added with **Add** lands where the pointer is, on top of a card; this placing is unchanged from main. The copy still has no example settings files for `packages/dashboard` and `packages/server`.

## Proof

Not proven: promises 21, 22, 23.

1. A card's earlier version opens, and you can go back to the newest
   - **Did:** Had Doodle change a card, pressed 'The version before' and 'The newer version'; later went back two versions and forward again.
   - **Saw:** '1 of 2' showed both sold-out breads and '2 of 2' only the sourdough. Later it went 3, 2, 1, 2, 3 of 3.
     ![](issue-985-check4-version-before.png)
     ![](issue-985-check4-version-newest.png)
   - **Verdict:** Proven
2. You can type in the plan yourself; it stays after a reload and Doodle works with your text
   - **Did:** Pressed Edit in the plan, added 'only until 6 in the evening', saved, reloaded, then asked Doodle to put the plan's time on the card without naming it.
   - **Saw:** The sentence was still there, and Doodle wrote 'shown only until 6 in the evening' on the card.
     ![](issue-985-check4-plan-typed.png)
     ![](issue-985-check4-plan-used.png)
   - **Verdict:** Proven
3. A picture added, pasted or dropped on the board is still there after a reload
   - **Did:** Added a picture with Add and File, reloaded; then dropped one and pasted one, and reloaded again.
   - **Mocked:** The drop and the paste were sent to the page by a script, not by a real mouse and clipboard.
   - **Saw:** All three pictures were on the board after the reload.
     ![](issue-985-check4-picture.png)
     ![](issue-985-check4-drop-paste.png)
   - **Verdict:** Proven
4. What was not picked is put away, one tap from being shown and brought back
   - **Did:** Asked Doodle to make a second way and put it away, pressed '1 other, show it', then 'Bring back' and reloaded.
   - **Saw:** The banner card was hidden under '1 other, show it', showed faded with 'Bring back', and stayed on the board after bringing it back.
     ![](issue-985-check4-put-away.png)
     ![](issue-985-check4-shown.png)
     ![](issue-985-check4-brought-back.png)
   - **Verdict:** Proven
5. On a phone, 'Show me' in the talk goes to the card Doodle points at
   - **Did:** At phone width had Doodle ask about a card and point at it, moved the board away, pressed 'Show me'.
   - **Saw:** The empty view moved back to that card. The page had no sideways scroll.
     ![](issue-985-check4-show-me-before.png)
     ![](issue-985-check4-show-me.png)
   - **Verdict:** Proven
6. A question from building opens as a talk with what was found and a suggested answer, and agreeing answers the same card
   - **Did:** Opened an exploration carrying a question for #49 and pressed 'Agree, and go on', then read card #49.
   - **Mocked:** I wrote the question into the exploration's file instead of having the builder ask it.
   - **Saw:** The question, 'What was found' and the suggested answer stood above the talk. #49 got the agreed answer and is in To do.
     ![](issue-985-check4-question.png)
   - **Verdict:** Proven
7. A line in our-way.md changes what Doodle draws next
   - **Did:** Wrote 'every new card carries DRAFT' in the demo's our-way.md and asked for cards in a new exploration and in one already under way.
   - **Saw:** The new one had DRAFT at once. The older one missed it twice; after this round's fix its next card carried DRAFT and Doodle said the team's page asks for it.
     ![](issue-985-check4-our-way-new.png)
     ![](issue-985-check4-our-way-fixed.png)
   - **Verdict:** Proven
8. An upgrade leaves the team's our-way.md alone
   - **Did:** Ran packages/server/test/upgrade-expert-switch.test.ts, 'a team's own page is left to them'.
   - **Saw:** It passed: the team's page is unchanged after the upgrade step.
   - **Verdict:** Proven
9. The plan takes over nothing word for word from what somebody said, and a person's words and every version are kept
   - **Did:** Ran packages/server/test/plan-card.test.ts, 'what somebody said is never taken over word for word' and 'a person's words are theirs, every version is kept'.
   - **Saw:** Both passed: a long quoted run is caught, and a person's words and all versions stay.
   - **Verdict:** Proven
10. Doodle turns an idea into drawings and a running copy of the app, with plainly named days as addresses
   - **Did:** Earlier round, not touched since: new exploration asking for a drawing and a working copy.
   - **Saw:** Drawn cards and an app card with 'Sold-out day' and 'Normal day'. General made-up days are no longer separate switches.
     ![](issue-985-check3-sent-board.png)
   - **Verdict:** Proven
11. Questions come one at a time, and 'What would you do?' shows a pick, why, and 'Do that'
   - **Did:** Earlier round, not touched since: pressed 'What would you do?', then 'Do that'.
   - **Saw:** A pick with its reason showed, and 'Do that' answered the question.
     ![](issue-985-check3-would.png)
   - **Verdict:** Proven
12. The plan is one text with pictures, including the running app, and a folded part for Bolt
   - **Did:** Earlier round, not touched since: opened the plan of an exploration with a running app.
   - **Saw:** Three parts, pictures of the app and 'The same, exact, for Bolt'.
     ![](issue-985-check3-plan.png)
     ![](issue-985-check3-plan-end.png)
   - **Verdict:** Proven
13. Sending: the Expert reads once and says one short message; 'Let Bolt decide' sends the ticket to To do
   - **Did:** Earlier round sent an older exploration and pressed 'Let Bolt decide'; this round pressed Send once more on a new one.
   - **Saw:** The older one became #917 in To do. This round the Expert gave one message with 'Let's settle it' and 'Let Bolt decide'.
     ![](issue-985-check3-x1-finding.png)
     ![](issue-985-check4-expert-cannot.png)
   - **Verdict:** Proven
14. Sending an exploration that came from a ticket moves that same ticket
   - **Did:** Earlier round, not touched since: linked an exploration to #49, sent it and pressed 'Let Bolt decide'.
   - **Mocked:** The link to the ticket was written into the files.
   - **Saw:** #49 itself went to To do with the plan.
   - **Verdict:** Proven
15. Changes made in the app's copy are saved and pushed before sending
   - **Did:** Earlier round, not touched since: sent an exploration with a running copy and looked at its branch.
   - **Mocked:** A local stand-in for the remote.
   - **Saw:** Leftover changes were committed and the branch matched the stand-in remote.
   - **Verdict:** Proven
16. After sending, Plan, Doodle and Expert stay, the app card shows its picture, and the ticket has the pictures
   - **Did:** Earlier round, not touched since: reopened a sent exploration and its card.
   - **Saw:** The buttons stayed, the app card showed its picture and the ticket had the plan with it.
     ![](issue-985-check3-sent-board.png)
     ![](issue-985-check3-ticket.png)
   - **Verdict:** Proven
17. A card that misbehaves stops only itself and cannot reach the page, the sign-in or the network
   - **Did:** Earlier round, not touched since: cards with an endless loop, a script error and attempts to reach out.
   - **Saw:** The broken ones said they stopped, reaching out was blocked, the others kept working.
     ![](issue-985-check3-broken.png)
   - **Verdict:** Proven
18. The new screens work in German and Italian and on a phone without sideways scrolling
   - **Did:** Earlier round, not touched since: plan, finding and sent view in Italian, sent view on a phone in German.
   - **Saw:** Words were translated and nothing scrolled sideways.
     ![](issue-985-check3-it-sent.png)
     ![](issue-985-check3-de-phone.png)
   - **Verdict:** Proven
19. The new cards and panels work by keyboard, and nothing pulses with reduced motion
   - **Did:** Earlier round, not touched since: tabbed through cards and panels and watched with reduced motion.
   - **Saw:** Cards and buttons took focus, panels gave it back, nothing animated.
     ![](issue-985-check3-reduced.png)
   - **Verdict:** Proven
20. The Doodle and Expert panels show their real files and tools
   - **Did:** Earlier round: opened both panels. This round also read what the panel is given after writing our-way.md.
   - **Saw:** Files, tools and what Kobble makes sure of showed; the team's own our-way.md was marked as theirs.
     ![](issue-985-check3-doodle.png)
     ![](issue-985-check3-expert.png)
   - **Verdict:** Proven
21. When the Expert cannot run, the message says so and the plan can still be sent
   - **Verdict:** Not proven: I could not make the Expert fail on screen. The test 'an Expert that cannot run says so, and the next send goes' passes.
   - **Look at:** Sending while the AI cannot be reached
   - **Try it:** Send an exploration while Claude is out of reach, then press Send again.
   - **Should see:** A message that the Expert could not read the plan, and the second press sends it.
22. With the board out of reach, sending loses nothing and makes nothing twice
   - **Verdict:** Not proven: Not tried live in any round.
   - **Look at:** Sending while the board cannot be reached
   - **Try it:** Send an exploration while offline, then send it again when back online.
   - **Should see:** An error the first time, then exactly one ticket.
23. On a computer without the picture browser, the plan still shows a running app as a picture
   - **Verdict:** Not proven: Not tried; the builder says only the card's line of text shows there.
   - **Look at:** The plan's picture of a running app on such a computer
   - **Try it:** Send an exploration with a running app on a computer without the server's Playwright browser.
   - **Should see:** A picture of the app; today expect only the card's text.

## Feature check limited

I could not make the Expert fail on screen (an oversized project file did not stop it). Sending with the board out of reach and a computer without the picture browser were not tried live. The 15 minutes in the product were used up.

## Next step

Your three tries work, and one small fault I found is fixed. Not seen live: sending while the AI or the board cannot be reached. If that is wrong, a send could fail or make a ticket twice.

<!-- software-factory:check {"promises":[{"promise":"A card's earlier version opens, and you can go back to the newest","verdict":"proven","did":"Had Doodle change a card, pressed 'The version before' and 'The newer version'; later went back two versions and forward again.","saw":"'1 of 2' showed both sold-out breads and '2 of 2' only the sourdough. Later it went 3, 2, 1, 2, 3 of 3.","screenshots":["factory/runs/issue-985-check4-version-before.png","factory/runs/issue-985-check4-version-newest.png"]},{"promise":"You can type in the plan yourself; it stays after a reload and Doodle works with your text","verdict":"proven","did":"Pressed Edit in the plan, added 'only until 6 in the evening', saved, reloaded, then asked Doodle to put the plan's time on the card without naming it.","saw":"The sentence was still there, and Doodle wrote 'shown only until 6 in the evening' on the card.","screenshots":["factory/runs/issue-985-check4-plan-typed.png","factory/runs/issue-985-check4-plan-used.png"]},{"promise":"A picture added, pasted or dropped on the board is still there after a reload","verdict":"proven","did":"Added a picture with Add and File, reloaded; then dropped one and pasted one, and reloaded again.","saw":"All three pictures were on the board after the reload.","mocked":"The drop and the paste were sent to the page by a script, not by a real mouse and clipboard.","screenshots":["factory/runs/issue-985-check4-picture.png","factory/runs/issue-985-check4-drop-paste.png"]},{"promise":"What was not picked is put away, one tap from being shown and brought back","verdict":"proven","did":"Asked Doodle to make a second way and put it away, pressed '1 other, show it', then 'Bring back' and reloaded.","saw":"The banner card was hidden under '1 other, show it', showed faded with 'Bring back', and stayed on the board after bringing it back.","screenshots":["factory/runs/issue-985-check4-put-away.png","factory/runs/issue-985-check4-shown.png","factory/runs/issue-985-check4-brought-back.png"]},{"promise":"On a phone, 'Show me' in the talk goes to the card Doodle points at","verdict":"proven","did":"At phone width had Doodle ask about a card and point at it, moved the board away, pressed 'Show me'.","saw":"The empty view moved back to that card. The page had no sideways scroll.","screenshots":["factory/runs/issue-985-check4-show-me-before.png","factory/runs/issue-985-check4-show-me.png"]},{"promise":"A question from building opens as a talk with what was found and a suggested answer, and agreeing answers the same card","verdict":"proven","did":"Opened an exploration carrying a question for #49 and pressed 'Agree, and go on', then read card #49.","saw":"The question, 'What was found' and the suggested answer stood above the talk. #49 got the agreed answer and is in To do.","mocked":"I wrote the question into the exploration's file instead of having the builder ask it.","screenshots":["factory/runs/issue-985-check4-question.png"]},{"promise":"A line in our-way.md changes what Doodle draws next","verdict":"proven","did":"Wrote 'every new card carries DRAFT' in the demo's our-way.md and asked for cards in a new exploration and in one already under way.","saw":"The new one had DRAFT at once. The older one missed it twice; after this round's fix its next card carried DRAFT and Doodle said the team's page asks for it.","screenshots":["factory/runs/issue-985-check4-our-way-new.png","factory/runs/issue-985-check4-our-way-fixed.png"]},{"promise":"An upgrade leaves the team's our-way.md alone","verdict":"proven","did":"Ran packages/server/test/upgrade-expert-switch.test.ts, 'a team's own page is left to them'.","saw":"It passed: the team's page is unchanged after the upgrade step."},{"promise":"The plan takes over nothing word for word from what somebody said, and a person's words and every version are kept","verdict":"proven","did":"Ran packages/server/test/plan-card.test.ts, 'what somebody said is never taken over word for word' and 'a person's words are theirs, every version is kept'.","saw":"Both passed: a long quoted run is caught, and a person's words and all versions stay."},{"promise":"Doodle turns an idea into drawings and a running copy of the app, with plainly named days as addresses","verdict":"proven","did":"Earlier round, not touched since: new exploration asking for a drawing and a working copy.","saw":"Drawn cards and an app card with 'Sold-out day' and 'Normal day'. General made-up days are no longer separate switches.","doubts":[13],"screenshots":["factory/runs/issue-985-check3-sent-board.png"]},{"promise":"Questions come one at a time, and 'What would you do?' shows a pick, why, and 'Do that'","verdict":"proven","did":"Earlier round, not touched since: pressed 'What would you do?', then 'Do that'.","saw":"A pick with its reason showed, and 'Do that' answered the question.","screenshots":["factory/runs/issue-985-check3-would.png"]},{"promise":"The plan is one text with pictures, including the running app, and a folded part for Bolt","verdict":"proven","did":"Earlier round, not touched since: opened the plan of an exploration with a running app.","saw":"Three parts, pictures of the app and 'The same, exact, for Bolt'.","doubts":[7],"screenshots":["factory/runs/issue-985-check3-plan.png","factory/runs/issue-985-check3-plan-end.png"]},{"promise":"Sending: the Expert reads once and says one short message; 'Let Bolt decide' sends the ticket to To do","verdict":"proven","did":"Earlier round sent an older exploration and pressed 'Let Bolt decide'; this round pressed Send once more on a new one.","saw":"The older one became #917 in To do. This round the Expert gave one message with 'Let's settle it' and 'Let Bolt decide'.","doubts":[5,8,12],"screenshots":["factory/runs/issue-985-check3-x1-finding.png","factory/runs/issue-985-check4-expert-cannot.png"]},{"promise":"Sending an exploration that came from a ticket moves that same ticket","verdict":"proven","did":"Earlier round, not touched since: linked an exploration to #49, sent it and pressed 'Let Bolt decide'.","saw":"#49 itself went to To do with the plan.","mocked":"The link to the ticket was written into the files.","doubts":[14]},{"promise":"Changes made in the app's copy are saved and pushed before sending","verdict":"proven","did":"Earlier round, not touched since: sent an exploration with a running copy and looked at its branch.","saw":"Leftover changes were committed and the branch matched the stand-in remote.","mocked":"A local stand-in for the remote."},{"promise":"After sending, Plan, Doodle and Expert stay, the app card shows its picture, and the ticket has the pictures","verdict":"proven","did":"Earlier round, not touched since: reopened a sent exploration and its card.","saw":"The buttons stayed, the app card showed its picture and the ticket had the plan with it.","screenshots":["factory/runs/issue-985-check3-sent-board.png","factory/runs/issue-985-check3-ticket.png"]},{"promise":"A card that misbehaves stops only itself and cannot reach the page, the sign-in or the network","verdict":"proven","did":"Earlier round, not touched since: cards with an endless loop, a script error and attempts to reach out.","saw":"The broken ones said they stopped, reaching out was blocked, the others kept working.","doubts":[3],"screenshots":["factory/runs/issue-985-check3-broken.png"]},{"promise":"The new screens work in German and Italian and on a phone without sideways scrolling","verdict":"proven","did":"Earlier round, not touched since: plan, finding and sent view in Italian, sent view on a phone in German.","saw":"Words were translated and nothing scrolled sideways.","doubts":[2,10,16],"screenshots":["factory/runs/issue-985-check3-it-sent.png","factory/runs/issue-985-check3-de-phone.png"]},{"promise":"The new cards and panels work by keyboard, and nothing pulses with reduced motion","verdict":"proven","did":"Earlier round, not touched since: tabbed through cards and panels and watched with reduced motion.","saw":"Cards and buttons took focus, panels gave it back, nothing animated.","doubts":[1,6,9,15],"screenshots":["factory/runs/issue-985-check3-reduced.png"]},{"promise":"The Doodle and Expert panels show their real files and tools","verdict":"proven","did":"Earlier round: opened both panels. This round also read what the panel is given after writing our-way.md.","saw":"Files, tools and what Kobble makes sure of showed; the team's own our-way.md was marked as theirs.","screenshots":["factory/runs/issue-985-check3-doodle.png","factory/runs/issue-985-check3-expert.png"]},{"promise":"When the Expert cannot run, the message says so and the plan can still be sent","verdict":"not-proven","why":"I could not make the Expert fail on screen. The test 'an Expert that cannot run says so, and the next send goes' passes.","look_at":"Sending while the AI cannot be reached","try_it":"Send an exploration while Claude is out of reach, then press Send again.","should_see":"A message that the Expert could not read the plan, and the second press sends it."},{"promise":"With the board out of reach, sending loses nothing and makes nothing twice","verdict":"not-proven","why":"Not tried live in any round.","doubts":[4,11],"look_at":"Sending while the board cannot be reached","try_it":"Send an exploration while offline, then send it again when back online.","should_see":"An error the first time, then exactly one ticket."},{"promise":"On a computer without the picture browser, the plan still shows a running app as a picture","verdict":"not-proven","why":"Not tried; the builder says only the card's line of text shows there.","doubts":[17],"look_at":"The plan's picture of a running app on such a computer","try_it":"Send an exploration with a running app on a computer without the server's Playwright browser.","should_see":"A picture of the app; today expect only the card's text."}],"limited":"I could not make the Expert fail on screen (an oversized project file did not stop it). Sending with the board out of reach and a computer without the picture browser were not tried live. The 15 minutes in the product were used up.","next_step":{"answer":"check-again","say":"Your three tries work, and one small fault I found is fixed. Not seen live: sending while the AI or the board cannot be reached. If that is wrong, a send could fail or make a ticket twice.","try_for_real":"Send an exploration with the Expert unable to run and with the board out of reach (make both stand-ins), and see that nothing is lost or made twice."},"try_it":{"open":"/explorations","set_up":"an exploration with the idea \"Show on the start page which bread is sold out today\""}} -->

<!-- prettier-ignore-end -->
