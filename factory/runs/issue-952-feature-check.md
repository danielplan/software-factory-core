# Feature check of card #952

<!-- prettier-ignore-start -->

A Kobble that runs only to be tried (the demo, prototypes of Kobble, builder and Try it copies) now keeps its feedback board on this computer. Sending from Send feedback, through Sprocket and by the builder itself all landed there, and nothing new appeared on the real repository. The cause is corrected at the one place every sender goes through; a normal factory sends as before. A sent post shows in Sprocket's window (there is no separate Feedback page).

While checking, one gap was closed: a prototype of an older Kobble, which has no made-up board, now gets a GitHub sign-in that cannot work, so its sending should be refused. In the demo project the check sent a wish (#1), a bug through Sprocket (#2), and made card #913, whose builder report became #3.

## Proof

Not proven: promise 9.

1. In the demo, a post sent from Send feedback lands on a made-up board on this computer, is shown with its state, and its link does not lead to the real board.
   - **Did:** Send feedback, "I wish Kobble could…", typed a title and one answer, pressed Send, clicked the followed post.
   - **Mocked:** The feedback board is the trial's own file on this computer instead of the repository's issues.
   - **Saw:** The window showed "as @trial", then #1 followed as "Sent" with "Sent as #1. I'll follow it above." The link is #trial-board/1 and opened the demo itself. The made-up board held #1.
     ![](issue-952-check-wish-sent.png)
   - **Verdict:** Proven
2. A bug Sprocket sends in the demo, with the real AI, lands on the made-up board.
   - **Did:** Ask a question: "Please send a bug to the Kobble makers for me: when I arrange Home, my order of the blocks is gone after a reload. Send it now…"
   - **Mocked:** Made-up feedback board; the AI was real.
   - **Saw:** Sprocket answered: "Sent: your bug about the Home block order being lost after a reload is now with Kobble's makers as post #2." The link is #trial-board/2 and the made-up board held it.
     ![](issue-952-check-sprocket.png)
   - **Verdict:** Proven
3. A problem with Kobble that the builder reports by itself from the demo lands on the made-up board.
   - **Did:** Made card #913 in the demo, asking the builder to end with a made-up Kobble problem, moved it to To do and switched the real builder on, then off again.
   - **Mocked:** Made-up card and made-up feedback board; the builder and its AI were real.
   - **Saw:** The card's report kept "sent":"#trial-board/3", and the made-up board held #3 "Trial: a made-up problem from the demo builder".
   - **Verdict:** Proven
4. A report a retrospective sends from a trial lands on the made-up board.
   - **Did:** Ran packages/server/test/trial-board.test.ts, "every way of sending lands on the made-up board and can be read back", and read how the retrospectives are wired. Retrospectives are not installed in the demo, so none was run there.
   - **Saw:** The test sends the retrospectives' way, reads the post back from the made-up board and asserts the stand-in real host was asked nothing.
   - **Verdict:** Proven
5. Prototype copies of Kobble and Try it copies are told they are trials.
   - **Did:** Ran try-it.test.ts, prototype-start-copies.test.ts, copy-env.test.ts and trial-board.test.ts, which now runs the prototype's own start command with a stand-in copy. The demo used in this check is started by the same command a Try it copy uses.
   - **Saw:** The tests assert KOBBLE_TRIAL=1 in the settings given to copies, Try it and the prototype's server.
   - **Verdict:** Proven
6. If the made-up board cannot be read or written, sending is refused with a plain sentence and never goes to the real board.
   - **Did:** Ran trial-board.test.ts, the two tests with a broken and an unwritable board.
   - **Saw:** Every way of sending is refused with "The made-up feedback board of this trial cannot be used, so nothing was sent." and the stand-in real host was asked nothing.
   - **Verdict:** Proven
7. The demo does not read the real board, and nothing from the trial reaches the real repository.
   - **Did:** Read the demo's board after sending, then opened the real repository's issues, newest first, signed out.
   - **Saw:** The demo listed only its own trial posts. The newest real issue was #996, a card of the team's; none of the three trial titles was there.
   - **Verdict:** Proven
8. A normal factory sends to the real board as before.
   - **Did:** Ran trial-board.test.ts, "a normal factory sends to the real board".
   - **Saw:** Without the trial setting, the host is GitHub's own and the stand-in for it is asked.
   - **Verdict:** Proven
9. A prototype copy of Kobble made before this change does not reach the real board either.
   - **Verdict:** Not proven: Such a copy now gets a GitHub sign-in that cannot work, and a test shows it gets it. No real old copy was tried: the GitHub command is blocked for this check, and a wrong guess would file a real issue.
   - **Look at:** Sending feedback from a prototype made on an older version of Kobble
   - **Try it:** Start a prototype made before this change, open Send feedback and look at what it says above the Send button, without pressing Send.
   - **Should see:** It does not show your GitHub name, and nothing can be sent to the real board.

## Feature check limited

Old prototype copies only: the GitHub command is blocked for this check, so it could not be shown that an old copy is really refused.

## Not checked

- An agent in a demo running GitHub's own command itself, or connecting GitHub or Jira by hand there, still uses your real sign-ins (outside what Kobble sends).
- Noticed: in Sprocket's window a followed post with a long title runs past the right edge (also before this card).
- Noticed: card #993 (trial copies never reach the outside) overlaps with these remaining gaps.

## Next step

Sending from the demo was seen to stay on this computer. Only prototypes made before this change were not tried; don't send feedback from one until it is brought up to date.

<!-- software-factory:check {"promises":[{"promise":"In the demo, a post sent from Send feedback lands on a made-up board on this computer, is shown with its state, and its link does not lead to the real board.","verdict":"proven","did":"Send feedback, \"I wish Kobble could…\", typed a title and one answer, pressed Send, clicked the followed post.","saw":"The window showed \"as @trial\", then #1 followed as \"Sent\" with \"Sent as #1. I'll follow it above.\" The link is #trial-board/1 and opened the demo itself. The made-up board held #1.","mocked":"The feedback board is the trial's own file on this computer instead of the repository's issues.","screenshots":["factory/runs/issue-952-check-wish-sent.png"]},{"promise":"A bug Sprocket sends in the demo, with the real AI, lands on the made-up board.","verdict":"proven","did":"Ask a question: \"Please send a bug to the Kobble makers for me: when I arrange Home, my order of the blocks is gone after a reload. Send it now…\"","saw":"Sprocket answered: \"Sent: your bug about the Home block order being lost after a reload is now with Kobble's makers as post #2.\" The link is #trial-board/2 and the made-up board held it.","mocked":"Made-up feedback board; the AI was real.","screenshots":["factory/runs/issue-952-check-sprocket.png"]},{"promise":"A problem with Kobble that the builder reports by itself from the demo lands on the made-up board.","verdict":"proven","did":"Made card #913 in the demo, asking the builder to end with a made-up Kobble problem, moved it to To do and switched the real builder on, then off again.","saw":"The card's report kept \"sent\":\"#trial-board/3\", and the made-up board held #3 \"Trial: a made-up problem from the demo builder\".","mocked":"Made-up card and made-up feedback board; the builder and its AI were real.","doubts":[1]},{"promise":"A report a retrospective sends from a trial lands on the made-up board.","verdict":"proven","did":"Ran packages/server/test/trial-board.test.ts, \"every way of sending lands on the made-up board and can be read back\", and read how the retrospectives are wired. Retrospectives are not installed in the demo, so none was run there.","saw":"The test sends the retrospectives' way, reads the post back from the made-up board and asserts the stand-in real host was asked nothing.","doubts":[1]},{"promise":"Prototype copies of Kobble and Try it copies are told they are trials.","verdict":"proven","did":"Ran try-it.test.ts, prototype-start-copies.test.ts, copy-env.test.ts and trial-board.test.ts, which now runs the prototype's own start command with a stand-in copy. The demo used in this check is started by the same command a Try it copy uses.","saw":"The tests assert KOBBLE_TRIAL=1 in the settings given to copies, Try it and the prototype's server.","doubts":[2]},{"promise":"If the made-up board cannot be read or written, sending is refused with a plain sentence and never goes to the real board.","verdict":"proven","did":"Ran trial-board.test.ts, the two tests with a broken and an unwritable board.","saw":"Every way of sending is refused with \"The made-up feedback board of this trial cannot be used, so nothing was sent.\" and the stand-in real host was asked nothing."},{"promise":"The demo does not read the real board, and nothing from the trial reaches the real repository.","verdict":"proven","did":"Read the demo's board after sending, then opened the real repository's issues, newest first, signed out.","saw":"The demo listed only its own trial posts. The newest real issue was #996, a card of the team's; none of the three trial titles was there."},{"promise":"A normal factory sends to the real board as before.","verdict":"proven","did":"Ran trial-board.test.ts, \"a normal factory sends to the real board\".","saw":"Without the trial setting, the host is GitHub's own and the stand-in for it is asked."},{"promise":"A prototype copy of Kobble made before this change does not reach the real board either.","verdict":"not-proven","why":"Such a copy now gets a GitHub sign-in that cannot work, and a test shows it gets it. No real old copy was tried: the GitHub command is blocked for this check, and a wrong guess would file a real issue.","doubts":[3],"look_at":"Sending feedback from a prototype made on an older version of Kobble","try_it":"Start a prototype made before this change, open Send feedback and look at what it says above the Send button, without pressing Send.","should_see":"It does not show your GitHub name, and nothing can be sent to the real board."}],"limited":"Old prototype copies only: the GitHub command is blocked for this check, so it could not be shown that an old copy is really refused.","not_checked":["An agent in a demo running GitHub's own command itself, or connecting GitHub or Jira by hand there, still uses your real sign-ins (outside what Kobble sends).","Noticed: in Sprocket's window a followed post with a long title runs past the right edge (also before this card).","Noticed: card #993 (trial copies never reach the outside) overlaps with these remaining gaps."],"next_step":{"answer":"safe","say":"Sending from the demo was seen to stay on this computer. Only prototypes made before this change were not tried; don't send feedback from one until it is brought up to date."},"try_it":{"open":"/"}} -->

<!-- prettier-ignore-end -->
