# Feature check of card #985

<!-- prettier-ignore-start -->

Explore is now one open talk. Doodle draws freely and runs the change in a copy of the app. The plan writes itself, with pictures. The Expert reads it once on sending, and the ticket goes to To do.

In this round I fixed three things:
- "Let Bolt decide" could still leave the ticket waiting, when the plan's own words called a point open.
- Closing the Bigger view lost the keyboard's place.
- "What would you do?" gave a pick without a reason.

Made in the demo project: X-7 (#916, sent before the fix, so it still waits for an answer), X-1 sent as #917, X-3 linked to #49 and sent, and four test cards on X-2. The builder there was not switched on.

Noticed: the copy has no `packages/dashboard/.env` or `packages/server/.env`. Please add example settings files. Without the server's Playwright browser, pictures of a running app fail silently.

## Proof

Not proven: promise 12.

1. Doodle turns an idea into a drawing and a running copy of the app, with plainly named days to switch between
   - **Did:** Started a new exploration about showing sold-out bread and asked for a drawing and a working copy (real AI).
   - **Saw:** In a few minutes there were drawn cards and an app card with 'Sold-out day' and 'Normal day'. General made-up days were not offered as separate switches.
     ![](issue-985-check3-sent-board.png)
     ![](issue-985-check3-would.png)
   - **Verdict:** Proven
2. Questions come one at a time, and 'What would you do?' shows a pick, why, and 'Do that'
   - **Did:** Pressed 'What would you do?', then 'Do that'.
   - **Saw:** It showed 'I would take Staff tap it' with the reason under it (added in this round), and 'Do that' answered the question.
     ![](issue-985-check3-would.png)
   - **Verdict:** Proven
3. The plan is one text in three parts, with pictures, including the running app, and a folded part for Bolt
   - **Did:** Opened Plan in X-7 and unfolded the last part.
   - **Saw:** 'What it does', 'What people see' with pictures of the running app and the staff page, 'What happens behind the scenes', and 'The same, exact, for Bolt'. On a computer without the server's Playwright browser, an app picture would still be only its line of text; that was not tried here.
     ![](issue-985-check3-plan.png)
     ![](issue-985-check3-plan-end.png)
   - **Verdict:** Proven
4. Sending: the Expert reads once and says one short message; 'Let Bolt decide' writes the points into the plan and the ticket goes to To do
   - **Did:** Sent X-7 in Italian and pressed 'Decida Bolt'. After the fix, sent X-1, an exploration from before, the same way.
   - **Saw:** X-7's ticket #916 still waited for an answer because the plan itself said a point was open. After the fix X-1 became #917 in To do.
     ![](issue-985-check3-it-sent.png)
     ![](issue-985-check3-x1-finding.png)
   - **Verdict:** Proven
5. Sending an exploration that came from a ticket moves that same ticket
   - **Did:** Linked the demo exploration X-3 to ticket #49, gave it a short plan, sent it and pressed 'Let Bolt decide'.
   - **Mocked:** I linked the exploration to the ticket and wrote its plan by editing its files, instead of starting it from Signals.
   - **Saw:** Ticket #49 itself went to To do with the plan on it. The Expert also noticed that my plan did not match the talk.
   - **Verdict:** Proven
6. Changes made in the app's copy are saved and pushed before sending
   - **Did:** Sent X-7, which had a running copy, then looked at its branch.
   - **Mocked:** A local stand-in for the remote; nothing reaches GitHub.
   - **Saw:** Leftover changes were committed, and the branch matched the demo's stand-in remote. Sending with the board out of reach was not tried live.
   - **Verdict:** Proven
7. After sending, Plan, Doodle and Expert stay, the app card shows its picture, and the ticket has the pictures
   - **Did:** Reopened X-7 after sending and followed 'See the card'.
   - **Saw:** The head says 'Handed off as #916', the app card shows its picture and 'The app is not running any more.', and the ticket shows the plan with the picture.
     ![](issue-985-check3-sent-board.png)
     ![](issue-985-check3-ticket.png)
   - **Verdict:** Proven
8. A card that misbehaves stops only itself and cannot reach the page, the sign-in or the network
   - **Did:** Added cards with an endless loop, a script error and attempts to reach out.
   - **Saw:** The loop and the error cards said they stopped working. The third showed 'page blocked, cookie blocked, net blocked', and the others kept working.
     ![](issue-985-check3-broken.png)
   - **Verdict:** Proven
9. The new screens work in German and Italian, and on a phone without sideways scrolling
   - **Did:** Opened the plan, sent and read the Expert's finding in Italian; opened the sent X-7 at phone width in German.
   - **Saw:** Buttons, the finding, the sent line and 'the app is not running' were in Italian or German. The phone page was exactly as wide as the screen. The plan's own text stays in the language of the talk.
     ![](issue-985-check3-it-sent.png)
     ![](issue-985-check3-de-phone.png)
   - **Verdict:** Proven
10. The new cards and panels work by keyboard, and nothing pulses with reduced motion
   - **Did:** Tabbed through the cards, opened and closed Bigger and the panels, and watched with reduced motion while Doodle worked.
   - **Saw:** Cards and buttons take focus. Bigger and the panels give focus back when closed. Nothing was animating. Escape pressed inside a card's own content stays in the card.
     ![](issue-985-check3-reduced.png)
   - **Verdict:** Proven
11. Doodle and Expert panels show what each is, its files, tools and what Kobble makes sure of; the command line still reads explorations
   - **Did:** Opened both panels and closed them with Escape; ran 'kobble explorations' and 'kobble show X-2'.
   - **Saw:** Both panels listed files, tools and Kobble's guarantees. The commands printed the list and the talk.
     ![](issue-985-check3-doodle.png)
     ![](issue-985-check3-expert.png)
   - **Verdict:** Proven
12. The rest of the card: versions and putting away, writing in the plan, add/paste/drop, a question from Bolt returning to the talk, the Expert being unavailable, names kept off the board, 'Show me' on a phone, and upgrade leaving our-way.md alone
   - **Verdict:** Not proven: I did not try these by hand in any round; only the automated tests cover them.
   - **Look at:** A card's earlier version, typing in the plan, adding a picture
   - **Try it:** In an exploration, ask Doodle to change a card, type in the plan, and drop a picture on the board.
   - **Should see:** Each does what the card says

## Next step

The main path works, including sending to To do. Several smaller promises have only been tested in code, so they are worth one more hands-on check.

<!-- software-factory:check {"promises":[{"promise":"Doodle turns an idea into a drawing and a running copy of the app, with plainly named days to switch between","verdict":"proven","did":"Started a new exploration about showing sold-out bread and asked for a drawing and a working copy (real AI).","saw":"In a few minutes there were drawn cards and an app card with 'Sold-out day' and 'Normal day'. General made-up days were not offered as separate switches.","doubts":[13],"screenshots":["factory/runs/issue-985-check3-sent-board.png","factory/runs/issue-985-check3-would.png"]},{"promise":"Questions come one at a time, and 'What would you do?' shows a pick, why, and 'Do that'","verdict":"proven","did":"Pressed 'What would you do?', then 'Do that'.","saw":"It showed 'I would take Staff tap it' with the reason under it (added in this round), and 'Do that' answered the question.","screenshots":["factory/runs/issue-985-check3-would.png"]},{"promise":"The plan is one text in three parts, with pictures, including the running app, and a folded part for Bolt","verdict":"proven","did":"Opened Plan in X-7 and unfolded the last part.","saw":"'What it does', 'What people see' with pictures of the running app and the staff page, 'What happens behind the scenes', and 'The same, exact, for Bolt'. On a computer without the server's Playwright browser, an app picture would still be only its line of text; that was not tried here.","doubts":[7,17],"screenshots":["factory/runs/issue-985-check3-plan.png","factory/runs/issue-985-check3-plan-end.png"]},{"promise":"Sending: the Expert reads once and says one short message; 'Let Bolt decide' writes the points into the plan and the ticket goes to To do","verdict":"proven","did":"Sent X-7 in Italian and pressed 'Decida Bolt'. After the fix, sent X-1, an exploration from before, the same way.","saw":"X-7's ticket #916 still waited for an answer because the plan itself said a point was open. After the fix X-1 became #917 in To do.","doubts":[5,8,12],"screenshots":["factory/runs/issue-985-check3-it-sent.png","factory/runs/issue-985-check3-x1-finding.png"]},{"promise":"Sending an exploration that came from a ticket moves that same ticket","verdict":"proven","did":"Linked the demo exploration X-3 to ticket #49, gave it a short plan, sent it and pressed 'Let Bolt decide'.","saw":"Ticket #49 itself went to To do with the plan on it. The Expert also noticed that my plan did not match the talk.","mocked":"I linked the exploration to the ticket and wrote its plan by editing its files, instead of starting it from Signals.","doubts":[14]},{"promise":"Changes made in the app's copy are saved and pushed before sending","verdict":"proven","did":"Sent X-7, which had a running copy, then looked at its branch.","saw":"Leftover changes were committed, and the branch matched the demo's stand-in remote. Sending with the board out of reach was not tried live.","mocked":"A local stand-in for the remote; nothing reaches GitHub.","doubts":[4,11]},{"promise":"After sending, Plan, Doodle and Expert stay, the app card shows its picture, and the ticket has the pictures","verdict":"proven","did":"Reopened X-7 after sending and followed 'See the card'.","saw":"The head says 'Handed off as #916', the app card shows its picture and 'The app is not running any more.', and the ticket shows the plan with the picture.","screenshots":["factory/runs/issue-985-check3-sent-board.png","factory/runs/issue-985-check3-ticket.png"]},{"promise":"A card that misbehaves stops only itself and cannot reach the page, the sign-in or the network","verdict":"proven","did":"Added cards with an endless loop, a script error and attempts to reach out.","saw":"The loop and the error cards said they stopped working. The third showed 'page blocked, cookie blocked, net blocked', and the others kept working.","doubts":[3],"screenshots":["factory/runs/issue-985-check3-broken.png"]},{"promise":"The new screens work in German and Italian, and on a phone without sideways scrolling","verdict":"proven","did":"Opened the plan, sent and read the Expert's finding in Italian; opened the sent X-7 at phone width in German.","saw":"Buttons, the finding, the sent line and 'the app is not running' were in Italian or German. The phone page was exactly as wide as the screen. The plan's own text stays in the language of the talk.","doubts":[2,10,16],"screenshots":["factory/runs/issue-985-check3-it-sent.png","factory/runs/issue-985-check3-de-phone.png"]},{"promise":"The new cards and panels work by keyboard, and nothing pulses with reduced motion","verdict":"proven","did":"Tabbed through the cards, opened and closed Bigger and the panels, and watched with reduced motion while Doodle worked.","saw":"Cards and buttons take focus. Bigger and the panels give focus back when closed. Nothing was animating. Escape pressed inside a card's own content stays in the card.","doubts":[1,6,9,15],"screenshots":["factory/runs/issue-985-check3-reduced.png"]},{"promise":"Doodle and Expert panels show what each is, its files, tools and what Kobble makes sure of; the command line still reads explorations","verdict":"proven","did":"Opened both panels and closed them with Escape; ran 'kobble explorations' and 'kobble show X-2'.","saw":"Both panels listed files, tools and Kobble's guarantees. The commands printed the list and the talk.","screenshots":["factory/runs/issue-985-check3-doodle.png","factory/runs/issue-985-check3-expert.png"]},{"promise":"The rest of the card: versions and putting away, writing in the plan, add/paste/drop, a question from Bolt returning to the talk, the Expert being unavailable, names kept off the board, 'Show me' on a phone, and upgrade leaving our-way.md alone","verdict":"not-proven","why":"I did not try these by hand in any round; only the automated tests cover them.","look_at":"A card's earlier version, typing in the plan, adding a picture","try_it":"In an exploration, ask Doodle to change a card, type in the plan, and drop a picture on the board.","should_see":"Each does what the card says"}],"next_step":{"answer":"check-again","say":"The main path works, including sending to To do. Several smaller promises have only been tested in code, so they are worth one more hands-on check.","try_for_real":"Card versions and putting one away, writing in the plan, adding, pasting and dropping a picture, a question from Bolt coming back into the talk, sending while the Expert cannot run, 'Show me' on a phone, and an upgrade leaving our-way.md alone."},"try_it":{"open":"/explorations","set_up":"an exploration with the idea \"Show on the start page which bread is sold out today\""}} -->

<!-- prettier-ignore-end -->
