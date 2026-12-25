# Feature check of card #1025

<!-- prettier-ignore-start -->

Sieve still sorts and tries bugs out by itself, but a bug now goes to the factory only when a person presses Hand off. Ready bugs sit in one row, "N bugs seen, ready to fix", with one Hand off for all and one for each. Checked in the running demo with the real Sieve on one made-up bug, and with edited demo data for the other states. Nothing needed fixing. In the demo project I added a promise to the shop's blueprint and one bug message, and cards #913 to #917 were handed off; the builder was never switched on.

## Proof

It works as intended: all 11 promises proven.

1. Sieve sorts and tries bugs out by itself, and a bug it has seen moves nowhere without a person.
   - **Did:** Added a message about the shop's first page showing only an error, let the real Sieve sort it and try it out, then opened the Factory page.
   - **Saw:** The ticket went from 'Waiting its turn' to 'Sieve is trying it out' to 'Seen'. '1 bug seen, ready to fix' appeared. To do still held only the demo's two cards.
     ![](issue-1025-check-ready.png)
   - **Verdict:** Proven
2. Ready bugs are one row with one Hand off, there only when at least one is ready.
   - **Did:** Looked at Signals with one, two and three ready bugs, and after handing off the last one.
   - **Saw:** '1 bug seen, ready to fix' and '3 bugs seen, ready to fix' with one Hand off. With none left, the row was gone.
     ![](issue-1025-check-ready.png)
     ![](issue-1025-check-row-gone.png)
   - **Verdict:** Proven
3. The row opens to each bug, where it was agreed and its own Hand off; a tap on a bug opens its ticket with the try-out's steps and pictures, and the tickets stay in their groups.
   - **Did:** Opened the row and a bug with the keyboard, again with Next folded, and opened the same ticket later to see its pictures.
   - **Saw:** Each line read 'Breaks what was agreed in shop/BLUEPRINT.md' with Hand off. The ticket opened below (a folded Next unfolded) with Sieve's steps and three pictures that loaded; it was still listed in Next.
     ![](issue-1025-check-ticket.png)
   - **Verdict:** Proven
4. Handing off moves the ticket to To do with its text, the steps and the pictures; with Bolt off it waits there.
   - **Did:** Handed off from the row and from Next with Bolt switched off, then opened the Factory page, card #917 and its Activity.
   - **Mocked:** The demo's board kept on this computer stands for GitHub; a real GitHub board was not tried.
   - **Saw:** #913, #915, #916 and #917 waited in To do. #917 showed the ticket's text and, under Activity, the six steps and what happened. The card holds three pictures; its window on this local board did not draw them, in code this card does not change.
     ![](issue-1025-check-todo.png)
     ![](issue-1025-check-card-activity.png)
   - **Verdict:** Proven
5. A clear bug that names where it was agreed, was seen and is on the board is ready, also when somebody edited it or put it in Next; one with a card about it, or not seen, is not, and says why without 'goes by itself'.
   - **Did:** Set up bugs in the demo's Sieve data: marked as edited and in Next, one about a card, one not seen; looked at the rows.
   - **Mocked:** These states were written into the demo's Sieve data instead of being reached through Sieve.
   - **Saw:** The edited one in Next counted as ready. The others were not in the row and read 'Something is already being done about it' and 'Waits for you: the try-out did not see it'.
     ![](issue-1025-check-not-ready.png)
   - **Verdict:** Proven
6. Hand off for all takes the bugs the row shows when pressed; one that cannot go says why and the others still go.
   - **Did:** With two ready bugs on screen, one pointing at a card that does not exist, made a third one ready behind the page and pressed Hand off on the row.
   - **Mocked:** The failure and the late bug were made by editing the demo's Sieve data.
   - **Saw:** The other shown bug left. The failing one stayed, the row opened and it read 'There is no card #9999 on the board.' The third stayed in the row, not handed off.
     ![](issue-1025-check-one-failed.png)
   - **Verdict:** Proven
7. Pressing Hand off twice makes no second card.
   - **Did:** Double-clicked Hand off on a ticket in Next, on the row for all, and on a single line of the row, then listed the board's cards.
   - **Saw:** Each handed-off bug is one card (#913, #915, #916, #917), with no duplicate.
     ![](issue-1025-check-todo.png)
   - **Verdict:** Proven
8. Next keeps its own 'Hand off N clear ones', and a bug handed off in one place is gone from the other.
   - **Did:** Looked at Next with two clear ones, handed one off from Next, then handed the rest off from the row.
   - **Saw:** 'Hand off 2 clear ones' was in Next's head. After the Next hand-off the row counted one fewer; after the row's, Next showed 0.
     ![](issue-1025-check-after-next.png)
   - **Verdict:** Proven
9. A recurring bug keeps its mark, and its card gets the label 'recurring' when handed off.
   - **Did:** Marked a ready bug as fixed once before, handed it off and opened the Factory page.
   - **Mocked:** The earlier fix was written into the demo's Sieve data.
   - **Saw:** The ticket read 'Recurring: fixed once before'; card #915 in To do carried 'recurring'.
     ![](issue-1025-check-todo.png)
   - **Verdict:** Proven
10. A bug that went by itself before keeps Take back and, taken back, is a normal ticket with its own Hand off that is not in the row; cards with 'auto-fix' still show it.
   - **Did:** Opened 'Handed off and finished', pressed Take back on an old by-itself entry, then opened the ticket; looked at the older cards on the board.
   - **Mocked:** The by-itself entry was written into the demo's Sieve data.
   - **Saw:** Take back was on that entry only. The ticket returned as 'Taken back: it waits for you' with Hand off and no ready row. Cards #899 to #901 still showed 'auto-fix'.
     ![](issue-1025-check-take-back.png)
   - **Verdict:** Proven
11. The row reads well closed and open, with a long title, at computer and phone width, in English, Italian and German, and works with the keyboard.
   - **Did:** Opened Signals in the three languages at 1280 and 390 px, closed and open, with a very long title; used Tab and Enter on the row.
   - **Saw:** '3 bug visti, pronti da correggere' and '3 Fehler gesehen, bereit zum Beheben'; long titles wrapped, nothing overflowed sideways, no console errors. Focus was visible on the row and on each bug.
     ![](issue-1025-check-it-phone-open.png)
     ![](issue-1025-check-de-phone-open.png)
   - **Verdict:** Proven

## Not checked

- A real GitHub board: hand-off and labels were tried only on the demo's board on this computer.
- The 'Hand off N clear ones' button itself was not pressed; its going on past a failure is the same code as the row's and is covered by tests.
- The card's window on the demo's local board shows the try-out's steps but does not draw its pictures; this card does not change that.

## Next step

Every promise was seen working in the demo. A real GitHub board was not tried.

<!-- software-factory:check {"promises":[{"promise":"Sieve sorts and tries bugs out by itself, and a bug it has seen moves nowhere without a person.","verdict":"proven","did":"Added a message about the shop's first page showing only an error, let the real Sieve sort it and try it out, then opened the Factory page.","saw":"The ticket went from 'Waiting its turn' to 'Sieve is trying it out' to 'Seen'. '1 bug seen, ready to fix' appeared. To do still held only the demo's two cards.","screenshots":["factory/runs/issue-1025-check-ready.png"]},{"promise":"Ready bugs are one row with one Hand off, there only when at least one is ready.","verdict":"proven","did":"Looked at Signals with one, two and three ready bugs, and after handing off the last one.","saw":"'1 bug seen, ready to fix' and '3 bugs seen, ready to fix' with one Hand off. With none left, the row was gone.","screenshots":["factory/runs/issue-1025-check-ready.png","factory/runs/issue-1025-check-row-gone.png"]},{"promise":"The row opens to each bug, where it was agreed and its own Hand off; a tap on a bug opens its ticket with the try-out's steps and pictures, and the tickets stay in their groups.","verdict":"proven","did":"Opened the row and a bug with the keyboard, again with Next folded, and opened the same ticket later to see its pictures.","saw":"Each line read 'Breaks what was agreed in shop/BLUEPRINT.md' with Hand off. The ticket opened below (a folded Next unfolded) with Sieve's steps and three pictures that loaded; it was still listed in Next.","screenshots":["factory/runs/issue-1025-check-ticket.png"]},{"promise":"Handing off moves the ticket to To do with its text, the steps and the pictures; with Bolt off it waits there.","verdict":"proven","did":"Handed off from the row and from Next with Bolt switched off, then opened the Factory page, card #917 and its Activity.","saw":"#913, #915, #916 and #917 waited in To do. #917 showed the ticket's text and, under Activity, the six steps and what happened. The card holds three pictures; its window on this local board did not draw them, in code this card does not change.","mocked":"The demo's board kept on this computer stands for GitHub; a real GitHub board was not tried.","doubts":[3],"screenshots":["factory/runs/issue-1025-check-todo.png","factory/runs/issue-1025-check-card-activity.png"]},{"promise":"A clear bug that names where it was agreed, was seen and is on the board is ready, also when somebody edited it or put it in Next; one with a card about it, or not seen, is not, and says why without 'goes by itself'.","verdict":"proven","did":"Set up bugs in the demo's Sieve data: marked as edited and in Next, one about a card, one not seen; looked at the rows.","saw":"The edited one in Next counted as ready. The others were not in the row and read 'Something is already being done about it' and 'Waits for you: the try-out did not see it'.","mocked":"These states were written into the demo's Sieve data instead of being reached through Sieve.","screenshots":["factory/runs/issue-1025-check-not-ready.png"]},{"promise":"Hand off for all takes the bugs the row shows when pressed; one that cannot go says why and the others still go.","verdict":"proven","did":"With two ready bugs on screen, one pointing at a card that does not exist, made a third one ready behind the page and pressed Hand off on the row.","saw":"The other shown bug left. The failing one stayed, the row opened and it read 'There is no card #9999 on the board.' The third stayed in the row, not handed off.","mocked":"The failure and the late bug were made by editing the demo's Sieve data.","screenshots":["factory/runs/issue-1025-check-one-failed.png"]},{"promise":"Pressing Hand off twice makes no second card.","verdict":"proven","did":"Double-clicked Hand off on a ticket in Next, on the row for all, and on a single line of the row, then listed the board's cards.","saw":"Each handed-off bug is one card (#913, #915, #916, #917), with no duplicate.","doubts":[2],"screenshots":["factory/runs/issue-1025-check-todo.png"]},{"promise":"Next keeps its own 'Hand off N clear ones', and a bug handed off in one place is gone from the other.","verdict":"proven","did":"Looked at Next with two clear ones, handed one off from Next, then handed the rest off from the row.","saw":"'Hand off 2 clear ones' was in Next's head. After the Next hand-off the row counted one fewer; after the row's, Next showed 0.","screenshots":["factory/runs/issue-1025-check-after-next.png"]},{"promise":"A recurring bug keeps its mark, and its card gets the label 'recurring' when handed off.","verdict":"proven","did":"Marked a ready bug as fixed once before, handed it off and opened the Factory page.","saw":"The ticket read 'Recurring: fixed once before'; card #915 in To do carried 'recurring'.","mocked":"The earlier fix was written into the demo's Sieve data.","doubts":[1],"screenshots":["factory/runs/issue-1025-check-todo.png"]},{"promise":"A bug that went by itself before keeps Take back and, taken back, is a normal ticket with its own Hand off that is not in the row; cards with 'auto-fix' still show it.","verdict":"proven","did":"Opened 'Handed off and finished', pressed Take back on an old by-itself entry, then opened the ticket; looked at the older cards on the board.","saw":"Take back was on that entry only. The ticket returned as 'Taken back: it waits for you' with Hand off and no ready row. Cards #899 to #901 still showed 'auto-fix'.","mocked":"The by-itself entry was written into the demo's Sieve data.","screenshots":["factory/runs/issue-1025-check-take-back.png"]},{"promise":"The row reads well closed and open, with a long title, at computer and phone width, in English, Italian and German, and works with the keyboard.","verdict":"proven","did":"Opened Signals in the three languages at 1280 and 390 px, closed and open, with a very long title; used Tab and Enter on the row.","saw":"'3 bug visti, pronti da correggere' and '3 Fehler gesehen, bereit zum Beheben'; long titles wrapped, nothing overflowed sideways, no console errors. Focus was visible on the row and on each bug.","doubts":[4],"screenshots":["factory/runs/issue-1025-check-it-phone-open.png","factory/runs/issue-1025-check-de-phone-open.png"]}],"not_checked":["A real GitHub board: hand-off and labels were tried only on the demo's board on this computer.","The 'Hand off N clear ones' button itself was not pressed; its going on past a failure is the same code as the row's and is covered by tests.","The card's window on the demo's local board shows the try-out's steps but does not draw its pictures; this card does not change that."],"next_step":{"answer":"ready","say":"Every promise was seen working in the demo. A real GitHub board was not tried."},"try_it":{"open":"/signals"}} -->

<!-- prettier-ignore-end -->
