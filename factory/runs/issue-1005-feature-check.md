# Feature check of card #1005

<!-- prettier-ignore-start -->

The usage log now follows the new Explore. It records what you, Doodle and the Expert say; each card when made, changed, put away, brought back or gone back to, with who did it; taps, drawings and added files; each version of the plan; each change and opened address of the running app; the Expert's looks and what was sent; and your team's own files for Doodle and the Expert. The setting's text says so in English, Italian and German, and a new feature page lists every event. While checking, I added a line to that page: a picture the log names can be missing when it could not be taken. The picture browser was missing on this computer, so I installed it (`playwright-core install chromium-headless-shell`).

## Proof

It works as intended: all 17 promises proven.

1. With the log on, one exploration can be followed from the first message to what was sent, with time and Kobble version, out of the log's folder alone.
   - **Did:** In the running page, with the real AI: a new exploration, cards, a tap, a file, a drawing, card changes, an app change, then Send it to be built. Read the log folder afterwards.
   - **Saw:** The page showed 'Handed off as #916'. The log held 61 lines for it, in time order, each with time, computer and version. The last plan before 'handoff-text' is in the sent text, and the last line is 'handed-off' with card 916.
     ![](issue-1005-cards.png)
     ![](issue-1005-sent.png)
   - **Verdict:** Proven
2. What each side said is recorded: the person, Doodle and the Expert.
   - **Did:** Wrote to Doodle twice, tapped an answer, and let the Expert speak during the talk and before sending.
   - **Saw:** The log had 3 'you-said', 3 'kobold-said' and 2 'expert-said' lines with the words on screen, for example the Expert's 'Nobody has said how soon the soonest pickup time is…'.
     ![](issue-1005-sent.png)
   - **Verdict:** Proven
3. Each card made, changed, put away, brought back or gone back to is recorded with its content at that moment and who did it.
   - **Did:** Asked Doodle to reword a card and put it away; then showed it, pressed 'Bring back', then 'The version before'.
   - **Saw:** card-made and card-changed (by kobold, version 2), card-put-away (by kobold), card-brought-back (by person, version 2), card-gone-back (by person, version 1), each with title and content.
     ![](issue-1005-away.png)
   - **Verdict:** Proven
4. Each tap on a card is recorded with what was tapped, and as a tap, not typed.
   - **Did:** Tapped 'Take this one' under 'Soonest time already picked' on Doodle's card.
   - **Saw:** A 'card-tapped' line with the card's title, 'Soonest time already picked', the line it put in the chat, and by person.
   - **Verdict:** Proven
5. What a person drew or added is recorded.
   - **Did:** Added a text file through Add, File, and drew a line with the Pen.
   - **Saw:** 'thing-added' lines for the file, the sketch and the mark, and copies of the file and the picture in the log folder.
     ![](issue-1005-drawn.png)
   - **Verdict:** Proven
6. Each change of the plan is recorded with its text and who made it.
   - **Did:** Followed the talk until sending.
   - **Saw:** 4 'plan' lines, each with the whole text and by kobold, the last one written at sending. A plan edited by a person was not typed here; the passing follow test covers it.
   - **Verdict:** Proven
7. Each change of the running app is recorded as a patch.
   - **Did:** Asked Doodle to add 'Pick your pickup time' to the shop's page in its running copy.
   - **Saw:** The running app showed the line; an 'app-changed' line appeared and the patch file beside the log added exactly that line. One version was made live; a second version's patch is covered by the passing tests.
     ![](issue-1005-app.png)
   - **Verdict:** Proven
8. Each address opened in the running app is recorded, with its picture.
   - **Did:** Gave the app card a second address, then picked the addresses by name on the card.
   - **Mocked:** The second address was added to the demo card's data, as Doodle had named only one.
   - **Saw:** 'address-opened' lines with name and address. After installing the missing picture browser, the computer and phone pictures were in the log folder. The pick made before that names two pictures that were never taken.
     ![](issue-1005-address.png)
   - **Verdict:** Proven
9. When the Expert was called or looked, what it said and what was done with it are recorded.
   - **Did:** Let Doodle call the Expert, then sent, read the Expert's warning and pressed 'Let Bolt decide'.
   - **Saw:** 'expert-called' (by kobold), 'expert-looked' (outcome point) and 'expert-said', then 'sent-after-warning' with leftToBolt true. Deciding a point by hand was not clicked; the passing follow test covers it.
   - **Verdict:** Proven
10. Sending records what the Expert's last read found, what the person chose, and the ticket's number.
   - **Did:** Pressed 'Send it to be built', then 'Let Bolt decide'.
   - **Saw:** 'expert-read-before-sending' (found, with the text on screen), 'send-chosen' (split false, planned false), 'handoff-text' and 'handed-off' with card 916.
     ![](issue-1005-sent.png)
   - **Verdict:** Proven
11. Which our-way.md and own files were in use is written once per exploration, and again when they change.
   - **Did:** Put an our-way.md for Doodle in the demo project, then ran the exploration with many saves and a server restart.
   - **Saw:** One 'own-files' line with the file's words, not repeated afterwards. The log held an empty list from before the file existed. A change within one exploration is also covered by the passing test 'own files are written again only when they change'.
   - **Verdict:** Proven
12. An update of Kobble in the middle of an exploration: the lines before and after name their own version.
   - **Did:** Changed the version to 0.16.99 halfway, restarted the server, then sent; put the version back afterwards.
   - **Mocked:** A changed version number and a restart stand in for a real update.
   - **Saw:** Earlier lines say 0.16.8, the lines of the sending say 0.16.99.
   - **Verdict:** Proven
13. With the log off nothing is written; when its folder cannot be written to, everything else goes on working.
   - **Did:** Made the log file read-only and drew; then set 'Keep a usage log' to Off on Settings and drew again.
   - **Saw:** Both drawings landed on the board, and the log stayed at 78 lines each time.
     ![](issue-1005-unwritable.png)
     ![](issue-1005-off.png)
   - **Verdict:** Proven
14. Nothing recorded before is lost, unless the thing itself is gone; the run file lists each event and what became of it.
   - **Did:** Read the run file's table of events against the change, and ran usage-log.test.ts.
   - **Saw:** The table lists every event; only those of variants and the switch are gone. 10 of 10 tests pass, among them the prototype, picture, concept and Expert decision events.
   - **Verdict:** Proven
15. Lines are only added, kept outside the repository and never sent; logs from before stay as they are and old lines without a version are still valid.
   - **Did:** Ran usage-lines.test.ts and usage-log.test.ts, read the change, and parsed the whole log file line by line.
   - **Saw:** The tests keep an old line without a version untouched and put the folder next to the project by default; every line of the live log parsed; the change adds no sending.
   - **Verdict:** Proven
16. A test fails when something in an exploration is saved without going through the log.
   - **Did:** Read and ran packages/server/test/usage-saves.test.ts.
   - **Saw:** Both tests pass: every save or put of the store must be overridden by the logging store, and no file of the explorations extension is written beside it unless named with a reason.
   - **Verdict:** Proven
17. The setting's text says what is recorded now, in plain words, in English, Italian and German.
   - **Did:** Opened Settings, Advanced, in English, then switched the language to Italiano and Deutsch.
   - **Saw:** The Usage log text and help read in each language and name the talk, cards, taps, drawings and files, plan, sending, app pictures and own files.
     ![](issue-1005-setting.png)
     ![](issue-1005-setting-it.png)
     ![](issue-1005-setting-de.png)
   - **Verdict:** Proven

## Not checked

- Settings' names and labels ("Usage log", "Keep a usage log") stay English in Italian and German, as for every setting group.

## Next step

One exploration was followed live from the first message to ticket #916 out of the log folder.

<!-- software-factory:check {"promises":[{"promise":"With the log on, one exploration can be followed from the first message to what was sent, with time and Kobble version, out of the log's folder alone.","verdict":"proven","did":"In the running page, with the real AI: a new exploration, cards, a tap, a file, a drawing, card changes, an app change, then Send it to be built. Read the log folder afterwards.","saw":"The page showed 'Handed off as #916'. The log held 61 lines for it, in time order, each with time, computer and version. The last plan before 'handoff-text' is in the sent text, and the last line is 'handed-off' with card 916.","screenshots":["factory/runs/issue-1005-cards.png","factory/runs/issue-1005-sent.png"]},{"promise":"What each side said is recorded: the person, Doodle and the Expert.","verdict":"proven","did":"Wrote to Doodle twice, tapped an answer, and let the Expert speak during the talk and before sending.","saw":"The log had 3 'you-said', 3 'kobold-said' and 2 'expert-said' lines with the words on screen, for example the Expert's 'Nobody has said how soon the soonest pickup time is…'.","screenshots":["factory/runs/issue-1005-sent.png"]},{"promise":"Each card made, changed, put away, brought back or gone back to is recorded with its content at that moment and who did it.","verdict":"proven","did":"Asked Doodle to reword a card and put it away; then showed it, pressed 'Bring back', then 'The version before'.","saw":"card-made and card-changed (by kobold, version 2), card-put-away (by kobold), card-brought-back (by person, version 2), card-gone-back (by person, version 1), each with title and content.","doubts":[2],"screenshots":["factory/runs/issue-1005-away.png"]},{"promise":"Each tap on a card is recorded with what was tapped, and as a tap, not typed.","verdict":"proven","did":"Tapped 'Take this one' under 'Soonest time already picked' on Doodle's card.","saw":"A 'card-tapped' line with the card's title, 'Soonest time already picked', the line it put in the chat, and by person."},{"promise":"What a person drew or added is recorded.","verdict":"proven","did":"Added a text file through Add, File, and drew a line with the Pen.","saw":"'thing-added' lines for the file, the sketch and the mark, and copies of the file and the picture in the log folder.","doubts":[2],"screenshots":["factory/runs/issue-1005-drawn.png"]},{"promise":"Each change of the plan is recorded with its text and who made it.","verdict":"proven","did":"Followed the talk until sending.","saw":"4 'plan' lines, each with the whole text and by kobold, the last one written at sending. A plan edited by a person was not typed here; the passing follow test covers it."},{"promise":"Each change of the running app is recorded as a patch.","verdict":"proven","did":"Asked Doodle to add 'Pick your pickup time' to the shop's page in its running copy.","saw":"The running app showed the line; an 'app-changed' line appeared and the patch file beside the log added exactly that line. One version was made live; a second version's patch is covered by the passing tests.","doubts":[1],"screenshots":["factory/runs/issue-1005-app.png"]},{"promise":"Each address opened in the running app is recorded, with its picture.","verdict":"proven","did":"Gave the app card a second address, then picked the addresses by name on the card.","saw":"'address-opened' lines with name and address. After installing the missing picture browser, the computer and phone pictures were in the log folder. The pick made before that names two pictures that were never taken.","mocked":"The second address was added to the demo card's data, as Doodle had named only one.","doubts":[1],"screenshots":["factory/runs/issue-1005-address.png"]},{"promise":"When the Expert was called or looked, what it said and what was done with it are recorded.","verdict":"proven","did":"Let Doodle call the Expert, then sent, read the Expert's warning and pressed 'Let Bolt decide'.","saw":"'expert-called' (by kobold), 'expert-looked' (outcome point) and 'expert-said', then 'sent-after-warning' with leftToBolt true. Deciding a point by hand was not clicked; the passing follow test covers it."},{"promise":"Sending records what the Expert's last read found, what the person chose, and the ticket's number.","verdict":"proven","did":"Pressed 'Send it to be built', then 'Let Bolt decide'.","saw":"'expert-read-before-sending' (found, with the text on screen), 'send-chosen' (split false, planned false), 'handoff-text' and 'handed-off' with card 916.","screenshots":["factory/runs/issue-1005-sent.png"]},{"promise":"Which our-way.md and own files were in use is written once per exploration, and again when they change.","verdict":"proven","did":"Put an our-way.md for Doodle in the demo project, then ran the exploration with many saves and a server restart.","saw":"One 'own-files' line with the file's words, not repeated afterwards. The log held an empty list from before the file existed. A change within one exploration is also covered by the passing test 'own files are written again only when they change'.","doubts":[3]},{"promise":"An update of Kobble in the middle of an exploration: the lines before and after name their own version.","verdict":"proven","did":"Changed the version to 0.16.99 halfway, restarted the server, then sent; put the version back afterwards.","saw":"Earlier lines say 0.16.8, the lines of the sending say 0.16.99.","mocked":"A changed version number and a restart stand in for a real update.","doubts":[3]},{"promise":"With the log off nothing is written; when its folder cannot be written to, everything else goes on working.","verdict":"proven","did":"Made the log file read-only and drew; then set 'Keep a usage log' to Off on Settings and drew again.","saw":"Both drawings landed on the board, and the log stayed at 78 lines each time.","doubts":[4],"screenshots":["factory/runs/issue-1005-unwritable.png","factory/runs/issue-1005-off.png"]},{"promise":"Nothing recorded before is lost, unless the thing itself is gone; the run file lists each event and what became of it.","verdict":"proven","did":"Read the run file's table of events against the change, and ran usage-log.test.ts.","saw":"The table lists every event; only those of variants and the switch are gone. 10 of 10 tests pass, among them the prototype, picture, concept and Expert decision events."},{"promise":"Lines are only added, kept outside the repository and never sent; logs from before stay as they are and old lines without a version are still valid.","verdict":"proven","did":"Ran usage-lines.test.ts and usage-log.test.ts, read the change, and parsed the whole log file line by line.","saw":"The tests keep an old line without a version untouched and put the folder next to the project by default; every line of the live log parsed; the change adds no sending."},{"promise":"A test fails when something in an exploration is saved without going through the log.","verdict":"proven","did":"Read and ran packages/server/test/usage-saves.test.ts.","saw":"Both tests pass: every save or put of the store must be overridden by the logging store, and no file of the explorations extension is written beside it unless named with a reason."},{"promise":"The setting's text says what is recorded now, in plain words, in English, Italian and German.","verdict":"proven","did":"Opened Settings, Advanced, in English, then switched the language to Italiano and Deutsch.","saw":"The Usage log text and help read in each language and name the talk, cards, taps, drawings and files, plan, sending, app pictures and own files.","screenshots":["factory/runs/issue-1005-setting.png","factory/runs/issue-1005-setting-it.png","factory/runs/issue-1005-setting-de.png"]}],"not_checked":["Settings' names and labels (\"Usage log\", \"Keep a usage log\") stay English in Italian and German, as for every setting group."],"next_step":{"answer":"ready","say":"One exploration was followed live from the first message to ticket #916 out of the log folder."},"try_it":{"open":"/explore","set_up":"an exploration with the idea \"Guests forget to pick a pickup time and then call the shop.\""}} -->

<!-- prettier-ignore-end -->
