# Feature check of card #921

<!-- prettier-ignore-start -->

Signals is now a simple backlog. Sieve reads what people said, keeps names on this computer, writes tickets on the team's board as goals rather than plans, and tries out bugs. A clear bug it has seen goes to To do by itself, and you can take it back. The plan's three decision records are written as one (0921), because the installed docs check does not yet allow several for one card. After the latest main was brought in, the card's own changes are unchanged; the Factory board and Signals were looked at again, and the nearby tests and type check pass. The other results below are from the check before that.

## Proof

Not proven: promises 12, 13, 14, 15, 16, 17, 18.

1. Sieve sorts what people said into tickets on the backlog, and you can see where each one went
   - **Did:** On Signals, pressed Go through them with the real AI (checked before the latest main came in, which left this untouched).
   - **Saw:** It showed what it was doing and a count, then '6 new tickets' and 'What went where', with tickets grouped by part of the shop.
     ![](issue-921-r3-board.png)
   - **Verdict:** Proven
2. A clear bug the try-out sees goes to To do by itself, and Take back holds
   - **Did:** Added a call saying the start page only shows a loading error, waited for the try-out, opened '1 clear bug went to the factory' and pressed Take back.
   - **Saw:** The ticket said 'Sieve is trying it out', then card #922 was in To do without anyone pressing anything. After Take back the card was in Backlog and the ticket said 'Taken back: it waits for you'. The card holds the steps, what was seen and pictures.
     ![](issue-921-r3-byitself.png)
     ![](issue-921-r3-taken-back.png)
   - **Verdict:** Proven
3. A ticket you dismiss can be put back and stays
   - **Did:** Dismissed the pick-up points ticket, refreshed the Factory board, then pressed Put back under 'Handed off and finished' and waited more than a minute.
   - **Saw:** The ticket came back and was still on Signals after the waits.
     ![](issue-921-r3-put-back.png)
   - **Verdict:** Proven
4. Names and private stories stay on this computer; the board gets a summary
   - **Did:** Added a message naming a person, a bakery and a grandmother, then searched every card for those names.
   - **Saw:** No card held any of them; the ticket said 'One person's wish, passed on by a relative'.
   - **Verdict:** Proven
5. A handed-off card says what should be true, not how to build it
   - **Did:** Pressed 'Yes, do it' on a ticket about the empty start page and read card #917.
   - **Saw:** The card said what people should see and how to tell it works, with 'No agreed plan yet'.
   - **Verdict:** Proven
6. You can order, edit and hand off tickets, and the board follows
   - **Did:** Put two tickets in Next, moved one up with Alt and the up arrow, reloaded, and renamed the dark-look ticket.
   - **Saw:** The new order was kept after reloading and card #51 had the new title.
   - **Verdict:** Proven
7. Stop ends a round without losing or doubling anything
   - **Did:** Added a message, pressed Stop while Sieve read it, then pressed Go through them.
   - **Saw:** After Stop, '1 interview · Go through them' was still offered. Going again made the one ticket about the receipt.
     ![](issue-921-r3-stop.png)
   - **Verdict:** Proven
8. Tickets kept only on this computer can be put on the board, and another computer's ticket shows up
   - **Did:** Took the board link off one ticket and pressed 'Put these on the board'. Made a card marked as written by Sieve elsewhere and refreshed.
   - **Mocked:** The board-less ticket was made by editing the demo's records, and the other computer's ticket was a card made by hand on this computer's board.
   - **Saw:** The bar said 1 new issue and was gone after pressing. The other ticket appeared, saying the words are on the computer that read them.
     ![](issue-921-r3-other.png)
   - **Verdict:** Proven
9. You can read Sieve's files, and a project's own file takes their place
   - **Did:** Gave the demo project its own our-way file and opened Sieve's panel.
   - **Mocked:** The file was written for the check and removed afterwards.
   - **Saw:** The panel listed its files and tools, with our-way.md marked 'yours' and showing the project's text.
     ![](issue-921-r3-panel.png)
   - **Verdict:** Proven
10. Signals works on a phone and in other languages
   - **Did:** Set Kobble to German and opened Signals at 390px wide.
   - **Saw:** The page's own words were German and nothing scrolled sideways.
     ![](issue-921-r3-phone-de.png)
   - **Verdict:** Proven
11. Cards show the auto-fix and recurring labels
   - **Did:** After the latest main was brought in, opened the Factory board again.
   - **Mocked:** These cards come from the demo's made-up data, not from a fix that happened.
   - **Saw:** Cards in Review and Done still showed the auto-fix and recurring chips.
     ![](issue-921-r4-board.png)
   - **Verdict:** Proven
12. On GitHub, the labels and group icons appear and a second computer reads them
   - **Verdict:** Not proven: The check's board is a made-up one on this computer; nothing reaches GitHub.
   - **Look at:** Labels on a real issue and pull request
   - **Try it:** On a project tracked on GitHub, let Sieve write a ticket and open the issue.
   - **Should see:** The issue has its group label with the icon, and a second computer shows the same group.
13. Bolt fixes the cause, and an auto-fix merges by itself unless it only covers the fault up
   - **Verdict:** Not proven: A full build and merge does not fit this check. The tests of merging pass after main changed how merging runs, but no auto-fix card was built and merged.
   - **Look at:** The first auto-fix card
   - **Try it:** Turn the builder on, let it take a clear bug and read its pull request.
   - **Should see:** The cause is named and fixed; a fix that only hides it comes back once, then waits in Review.
14. A bug that turns out to be meant that way goes to Explore as a goal question
   - **Verdict:** Not proven: Not fairly tried: the one real build tried it on a card that asked for the change outright.
   - **Look at:** A report that calls agreed behaviour broken
   - **Try it:** Report something the app does on purpose as a bug and let Bolt take the card.
   - **Should see:** The card goes to Explore with a question, and the same card carries on once you agree.
15. A fault that comes back after a fix is marked recurring
   - **Verdict:** Not proven: It needs a released fix and a later report; only tests cover it.
   - **Look at:** A repeat report after a release
   - **Try it:** After a fix is released, report the same fault again.
   - **Should see:** The ticket and card say recurring.
16. A bug is tried on the version the person used, and on a ticket from another computer
   - **Verdict:** Not proven: The version used was not tried; Try it out on another computer's ticket ran once and honestly said it could not try.
   - **Look at:** Try it out on a persona's bug
   - **Try it:** Press Try it out on a bug from a persona test or from a teammate's computer.
   - **Should see:** Steps and what was seen, naming the version tried.
17. An edit made while the board does not answer is sent later
   - **Verdict:** Not proven: The local board cannot be made unreachable from here; only a stand-in test covers it.
   - **Look at:** An edit made offline
   - **Try it:** Go offline, edit a ticket, then reconnect.
   - **Should see:** The issue gets the new text.
18. A dismissed ticket leaves the work in a sensible place on the board
   - **Verdict:** Not proven: Whether it should sit in the board's Done column is not decided by the plan.
   - **Look at:** Done on the board after Dismiss
   - **Try it:** Dismiss a ticket and open the Factory board.
   - **Should see:** The dismissed issue is closed, and you are happy with where it shows.

## Feature check limited

The check's board lives only on this computer, so real GitHub could not be seen. Releases, a full build with merge, and an unreachable board were not tried. The version used for a try-out and the goal question were left untried too.

## Not checked

- The sidebar's Signals count still counts signals already sorted.
- Sieve's our-way file can show its hidden comment as text in the panel.

## Next step

Sorting, privacy, the clear-bug route and Put back worked on screen, and the latest main did not change the card's work. Before relying on it, watch the first auto-fix merge and the first ticket on GitHub.

<!-- software-factory:check {"promises":[{"promise":"Sieve sorts what people said into tickets on the backlog, and you can see where each one went","verdict":"proven","did":"On Signals, pressed Go through them with the real AI (checked before the latest main came in, which left this untouched).","saw":"It showed what it was doing and a count, then '6 new tickets' and 'What went where', with tickets grouped by part of the shop.","screenshots":["factory/runs/issue-921-r3-board.png"]},{"promise":"A clear bug the try-out sees goes to To do by itself, and Take back holds","verdict":"proven","did":"Added a call saying the start page only shows a loading error, waited for the try-out, opened '1 clear bug went to the factory' and pressed Take back.","saw":"The ticket said 'Sieve is trying it out', then card #922 was in To do without anyone pressing anything. After Take back the card was in Backlog and the ticket said 'Taken back: it waits for you'. The card holds the steps, what was seen and pictures.","doubts":[1,2],"screenshots":["factory/runs/issue-921-r3-byitself.png","factory/runs/issue-921-r3-taken-back.png"]},{"promise":"A ticket you dismiss can be put back and stays","verdict":"proven","did":"Dismissed the pick-up points ticket, refreshed the Factory board, then pressed Put back under 'Handed off and finished' and waited more than a minute.","saw":"The ticket came back and was still on Signals after the waits.","screenshots":["factory/runs/issue-921-r3-put-back.png"]},{"promise":"Names and private stories stay on this computer; the board gets a summary","verdict":"proven","did":"Added a message naming a person, a bakery and a grandmother, then searched every card for those names.","saw":"No card held any of them; the ticket said 'One person's wish, passed on by a relative'."},{"promise":"A handed-off card says what should be true, not how to build it","verdict":"proven","did":"Pressed 'Yes, do it' on a ticket about the empty start page and read card #917.","saw":"The card said what people should see and how to tell it works, with 'No agreed plan yet'."},{"promise":"You can order, edit and hand off tickets, and the board follows","verdict":"proven","did":"Put two tickets in Next, moved one up with Alt and the up arrow, reloaded, and renamed the dark-look ticket.","saw":"The new order was kept after reloading and card #51 had the new title."},{"promise":"Stop ends a round without losing or doubling anything","verdict":"proven","did":"Added a message, pressed Stop while Sieve read it, then pressed Go through them.","saw":"After Stop, '1 interview · Go through them' was still offered. Going again made the one ticket about the receipt.","doubts":[9],"screenshots":["factory/runs/issue-921-r3-stop.png"]},{"promise":"Tickets kept only on this computer can be put on the board, and another computer's ticket shows up","verdict":"proven","did":"Took the board link off one ticket and pressed 'Put these on the board'. Made a card marked as written by Sieve elsewhere and refreshed.","saw":"The bar said 1 new issue and was gone after pressing. The other ticket appeared, saying the words are on the computer that read them.","mocked":"The board-less ticket was made by editing the demo's records, and the other computer's ticket was a card made by hand on this computer's board.","doubts":[10],"screenshots":["factory/runs/issue-921-r3-other.png"]},{"promise":"You can read Sieve's files, and a project's own file takes their place","verdict":"proven","did":"Gave the demo project its own our-way file and opened Sieve's panel.","saw":"The panel listed its files and tools, with our-way.md marked 'yours' and showing the project's text.","mocked":"The file was written for the check and removed afterwards.","screenshots":["factory/runs/issue-921-r3-panel.png"]},{"promise":"Signals works on a phone and in other languages","verdict":"proven","did":"Set Kobble to German and opened Signals at 390px wide.","saw":"The page's own words were German and nothing scrolled sideways.","screenshots":["factory/runs/issue-921-r3-phone-de.png"]},{"promise":"Cards show the auto-fix and recurring labels","verdict":"proven","did":"After the latest main was brought in, opened the Factory board again.","saw":"Cards in Review and Done still showed the auto-fix and recurring chips.","mocked":"These cards come from the demo's made-up data, not from a fix that happened.","doubts":[12],"screenshots":["factory/runs/issue-921-r4-board.png"]},{"promise":"On GitHub, the labels and group icons appear and a second computer reads them","verdict":"not-proven","why":"The check's board is a made-up one on this computer; nothing reaches GitHub.","doubts":[3,4,15,17],"look_at":"Labels on a real issue and pull request","try_it":"On a project tracked on GitHub, let Sieve write a ticket and open the issue.","should_see":"The issue has its group label with the icon, and a second computer shows the same group."},{"promise":"Bolt fixes the cause, and an auto-fix merges by itself unless it only covers the fault up","verdict":"not-proven","why":"A full build and merge does not fit this check. The tests of merging pass after main changed how merging runs, but no auto-fix card was built and merged.","doubts":[7,8,19,20],"look_at":"The first auto-fix card","try_it":"Turn the builder on, let it take a clear bug and read its pull request.","should_see":"The cause is named and fixed; a fix that only hides it comes back once, then waits in Review."},{"promise":"A bug that turns out to be meant that way goes to Explore as a goal question","verdict":"not-proven","why":"Not fairly tried: the one real build tried it on a card that asked for the change outright.","doubts":[22],"look_at":"A report that calls agreed behaviour broken","try_it":"Report something the app does on purpose as a bug and let Bolt take the card.","should_see":"The card goes to Explore with a question, and the same card carries on once you agree."},{"promise":"A fault that comes back after a fix is marked recurring","verdict":"not-proven","why":"It needs a released fix and a later report; only tests cover it.","doubts":[13,16],"look_at":"A repeat report after a release","try_it":"After a fix is released, report the same fault again.","should_see":"The ticket and card say recurring."},{"promise":"A bug is tried on the version the person used, and on a ticket from another computer","verdict":"not-proven","why":"The version used was not tried; Try it out on another computer's ticket ran once and honestly said it could not try.","doubts":[5,6,18],"look_at":"Try it out on a persona's bug","try_it":"Press Try it out on a bug from a persona test or from a teammate's computer.","should_see":"Steps and what was seen, naming the version tried."},{"promise":"An edit made while the board does not answer is sent later","verdict":"not-proven","why":"The local board cannot be made unreachable from here; only a stand-in test covers it.","doubts":[14,21],"look_at":"An edit made offline","try_it":"Go offline, edit a ticket, then reconnect.","should_see":"The issue gets the new text."},{"promise":"A dismissed ticket leaves the work in a sensible place on the board","verdict":"not-proven","why":"Whether it should sit in the board's Done column is not decided by the plan.","doubts":[11,23],"look_at":"Done on the board after Dismiss","try_it":"Dismiss a ticket and open the Factory board.","should_see":"The dismissed issue is closed, and you are happy with where it shows."}],"limited":"The check's board lives only on this computer, so real GitHub could not be seen. Releases, a full build with merge, and an unreachable board were not tried. The version used for a try-out and the goal question were left untried too.","not_checked":["The sidebar's Signals count still counts signals already sorted.","Sieve's our-way file can show its hidden comment as text in the panel."],"next_step":{"answer":"try-first","say":"Sorting, privacy, the clear-bug route and Put back worked on screen, and the latest main did not change the card's work. Before relying on it, watch the first auto-fix merge and the first ticket on GitHub."},"try_it":{"open":"/signals"}} -->

<!-- prettier-ignore-end -->
