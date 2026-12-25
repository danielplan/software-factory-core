# Feature check of card #1006

<!-- prettier-ignore-start -->

The usage log is now on unless somebody switches it off, and each new line says which Kobble version wrote it (`kobble`). While nothing was chosen, one line at the top of the pages says that Kobble writes down how it is used, only on this computer, with a link to the setting. It stays away once closed. Setup and Settings show On. Pages that fill the window, such as a board, don't show the line.

The check fixed one small thing: after switching the log Off on Settings, the line stayed until a reload. It now goes as soon as the setting is saved.

Noticed: on Settings › Advanced, the names and help texts of the settings groups, the usage log's included, show in English in Italian and German.

## Proof

It works as intended: all 10 promises proven.

1. With nothing chosen, in a new or an existing project, the log is on and is written after a message.
   - **Did:** In the demo project with nothing chosen, opened exploration X-1 and sent Doodle a message (real AI).
   - **Saw:** Doodle answered and new lines (you-said, kobold-said, board) appeared in the usage log beside the project.
   - **Verdict:** Proven
2. Setup's "How Kobble works" and Settings show the usage log On when nothing was chosen, and no text says it is off by default.
   - **Did:** Opened Settings › Advanced. Added a new empty project from the project picker, let the real setup coach draft it, and opened step 4, How Kobble works.
   - **Saw:** Settings shows "Keep a usage log: On" and "On (the standard)". Setup's Usage log tile has its switch On.
     ![](issue-1006-check-settings-on.png)
     ![](issue-1006-check-setup-switch.png)
   - **Verdict:** Proven
3. Where the log is on only because of the new default, one line says so, with a link to the setting.
   - **Did:** Opened Home with nothing chosen and pressed "Open the setting".
   - **Saw:** "Kobble writes down how it is used, for a study. It stays on this computer; nothing is sent anywhere." The link opened Settings › Advanced.
     ![](issue-1006-check-home-notice.png)
   - **Verdict:** Proven: The line is left out on a board, which fills the window, and shows on the other pages.
4. The line is in English, Italian and German.
   - **Did:** Opened the page with an Italian and a German browser, wide and at 390 px.
   - **Saw:** Italian: "Kobble annota come viene usato, per uno studio…". German: "Kobble schreibt für eine Studie mit, wie es benutzt wird…". Both fit.
     ![](issue-1006-check-home-it.png)
     ![](issue-1006-check-phone-de.png)
   - **Verdict:** Proven
5. The line does not show where somebody chose On or Off, and does not come back once closed.
   - **Did:** Chose Off, then On, on Settings. Went back to nothing chosen by removing the team's settings file, closed the line, reloaded and opened a second browser.
   - **Saw:** No line with Off or On chosen. After closing, no line after a reload or in the second browser. Off now removes the line at once (fixed during the check).
     ![](issue-1006-check-switched-off.png)
     ![](issue-1006-check-closed.png)
   - **Verdict:** Proven
6. Once switched Off on the page, nothing more is written.
   - **Did:** Chose Off on Settings, saved, then sent Doodle a message.
   - **Saw:** Doodle answered "still here" and the log stayed at 11 lines.
   - **Verdict:** Proven
7. Whoever chose Off keeps Off; an update never switches it on again.
   - **Did:** Ran the real upgrade command on a scratch copy of the demo, set back to version 0.12.0 with the log Off.
   - **Mocked:** A scratch copy of the demo project with its recorded version lowered, in place of an older real project.
   - **Saw:** It upgraded to 0.16.7 and the team's settings file still said the log is off. The test for Off in the older settings file passes too.
   - **Verdict:** Proven
8. Each new line says the Kobble version, and after an update the next line has the new one.
   - **Did:** Sent a message, raised the running version from 0.16.7 to 0.16.8, restarted the server and sent another. Restored the version afterwards.
   - **Mocked:** A release, made by changing the version number in the copy.
   - **Saw:** Earlier lines say 0.16.7 and the lines after the restart say 0.16.8. Older lines are not rewritten.
   - **Verdict:** Proven
9. A log folder that cannot be written to stops nothing.
   - **Did:** Made the demo's log folder and file read-only, then sent Doodle a message.
   - **Saw:** Doodle answered "working anyway" as usual and nothing was added to the log.
     ![](issue-1006-check-unwritable.png)
   - **Verdict:** Proven
10. Tests don't write a log next to the repository.
   - **Did:** Ran the usage, setup, hub and exploration tests and the server tests that use the example company, then looked for usage folders in and beside the repository.
   - **Saw:** No test failed, and the only usage folder found was the demo project's own.
   - **Verdict:** Proven

<!-- software-factory:check {"promises":[{"promise":"With nothing chosen, in a new or an existing project, the log is on and is written after a message.","verdict":"proven","did":"In the demo project with nothing chosen, opened exploration X-1 and sent Doodle a message (real AI).","saw":"Doodle answered and new lines (you-said, kobold-said, board) appeared in the usage log beside the project.","mocked":""},{"promise":"Setup's \"How Kobble works\" and Settings show the usage log On when nothing was chosen, and no text says it is off by default.","verdict":"proven","did":"Opened Settings › Advanced. Added a new empty project from the project picker, let the real setup coach draft it, and opened step 4, How Kobble works.","saw":"Settings shows \"Keep a usage log: On\" and \"On (the standard)\". Setup's Usage log tile has its switch On.","doubts":[1],"screenshots":["factory/runs/issue-1006-check-settings-on.png","factory/runs/issue-1006-check-setup-switch.png"]},{"promise":"Where the log is on only because of the new default, one line says so, with a link to the setting.","verdict":"proven","why":"The line is left out on a board, which fills the window, and shows on the other pages.","did":"Opened Home with nothing chosen and pressed \"Open the setting\".","saw":"\"Kobble writes down how it is used, for a study. It stays on this computer; nothing is sent anywhere.\" The link opened Settings › Advanced.","screenshots":["factory/runs/issue-1006-check-home-notice.png"]},{"promise":"The line is in English, Italian and German.","verdict":"proven","did":"Opened the page with an Italian and a German browser, wide and at 390 px.","saw":"Italian: \"Kobble annota come viene usato, per uno studio…\". German: \"Kobble schreibt für eine Studie mit, wie es benutzt wird…\". Both fit.","doubts":[4],"screenshots":["factory/runs/issue-1006-check-home-it.png","factory/runs/issue-1006-check-phone-de.png"]},{"promise":"The line does not show where somebody chose On or Off, and does not come back once closed.","verdict":"proven","did":"Chose Off, then On, on Settings. Went back to nothing chosen by removing the team's settings file, closed the line, reloaded and opened a second browser.","saw":"No line with Off or On chosen. After closing, no line after a reload or in the second browser. Off now removes the line at once (fixed during the check).","screenshots":["factory/runs/issue-1006-check-switched-off.png","factory/runs/issue-1006-check-closed.png"]},{"promise":"Once switched Off on the page, nothing more is written.","verdict":"proven","did":"Chose Off on Settings, saved, then sent Doodle a message.","saw":"Doodle answered \"still here\" and the log stayed at 11 lines."},{"promise":"Whoever chose Off keeps Off; an update never switches it on again.","verdict":"proven","did":"Ran the real upgrade command on a scratch copy of the demo, set back to version 0.12.0 with the log Off.","saw":"It upgraded to 0.16.7 and the team's settings file still said the log is off. The test for Off in the older settings file passes too.","mocked":"A scratch copy of the demo project with its recorded version lowered, in place of an older real project.","doubts":[2]},{"promise":"Each new line says the Kobble version, and after an update the next line has the new one.","verdict":"proven","did":"Sent a message, raised the running version from 0.16.7 to 0.16.8, restarted the server and sent another. Restored the version afterwards.","saw":"Earlier lines say 0.16.7 and the lines after the restart say 0.16.8. Older lines are not rewritten.","mocked":"A release, made by changing the version number in the copy.","doubts":[3]},{"promise":"A log folder that cannot be written to stops nothing.","verdict":"proven","did":"Made the demo's log folder and file read-only, then sent Doodle a message.","saw":"Doodle answered \"working anyway\" as usual and nothing was added to the log.","doubts":[5],"screenshots":["factory/runs/issue-1006-check-unwritable.png"]},{"promise":"Tests don't write a log next to the repository.","verdict":"proven","did":"Ran the usage, setup, hub and exploration tests and the server tests that use the example company, then looked for usage folders in and beside the repository.","saw":"No test failed, and the only usage folder found was the demo project's own."}]} -->

<!-- prettier-ignore-end -->
