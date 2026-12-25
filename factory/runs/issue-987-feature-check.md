# Feature check of card #987

<!-- prettier-ignore-start -->

Bolt now builds a card's whole plan in one go. The builder's guide tells it to, and a session that ends early with nothing wrong is followed by the next one in the same conversation, with a short message to go on. A card gets at most five sessions in a row (was three), then stops as Paused with Continue. Two sessions without a commit still stop it as a failure. A Build that the feature check sends back still gets the whole prompt, because it carries the list of changes.

While checking I fixed one miss: the status line on a card still counted to three, so sessions 4 and 5 read "session 3 of 3". It now counts to five.

**Tried with the real AI, in the copy's demo project**
- A made-up card with seven small steps was built in one session, one commit per step.
- A card told to end early twice ran three sessions without asking anything. The second and third got the short message in the same conversation.

In the demo project I added cards #913 and #914 and test notes on #47 and #50. #47 is left paused and Bolt is switched off.

**Noticed**
- The example company does not ignore `shop/node_modules/`, so it shows as untracked in a card's copy.
- Adding a "started" note by hand to a card in In progress that another computer held made this copy's Bolt take it.
- `packages/dashboard/.env` and `packages/server/.env` are ignored but have no example file.
- This repository's own `.claude/skills` and `.agents/skills` change only with its next upgrade, so its Bolt reads the old guide until then.

## Proof

Not proven: promises 2, 10.

1. Bolt builds the whole plan in one go and finishes when every step is built.
   - **Did:** Made card #914 with seven small steps in the demo project, moved it to To do and switched Bolt on with the real AI.
   - **Saw:** All seven files were built, one commit each, with no 'Session n of 5 done' note, so one session. The card went on to Review.
     ![](issue-987-check-trial-done.png)
   - **Verdict:** Proven
2. A long card that fills Bolt's memory is still built in one go, with the run file kept up to date and read again after a summary.
   - **Verdict:** Not proven: Only small made-up cards could be run in the time: none was long enough to fill the context. The guide's text says it; how the real AI behaves on a long card was not seen.
   - **Look at:** The next card with many steps
   - **Try it:** Move a card with six or more real steps to To do and open its Activity tab when it is done.
   - **Should see:** Every step built, and no 'Session 1 of 5 done' line, or only one or two before it finishes by itself.
3. If Bolt stops early with nothing wrong, Kobble sends it straight on without asking.
   - **Did:** Card #913 with the real AI, asked to end with 'continue' after each of its first two files.
   - **Saw:** Activity showed 'Session 1 of 5 done', the card's notes then 'Session 2 of 5 done', and the third session finished it: 'Card #913 is finished ... over three turns.' No question to the owner.
     ![](issue-987-check-session-2.png)
   - **Verdict:** Proven
4. A later session of the same job goes on in the same conversation with a short message; a new job gets the whole prompt.
   - **Did:** Read the Claude transcript of #913's real run, and ran packages/server/test/builder-sessions.test.ts.
   - **Saw:** Sessions 2 and 3 are in session 1's transcript file and begin '## Go on: card #913 ... Read the run file first' (3,711 characters against 7,684 for the first). The test asserts the same, and that after Continue the first session gets the whole prompt.
   - **Verdict:** Proven
5. At most five sessions in a row; after the fifth the card stops grey with Continue, which gives five more.
   - **Did:** Ran builder-sessions.test.ts and opened the demo's paused card #56 on the Factory page.
   - **Mocked:** Card #56 is a made-up paused card of the demo.
   - **Saw:** The test 'a builder still not finished after 5 sessions stops' passed: stopped as out of sessions, nothing pushed, and going on gave five more. #56 shows a grey Paused card: 'It used its five sessions and is not finished yet. Continue gives it five more.'
     ![](issue-987-check-paused-en.png)
   - **Verdict:** Proven
6. Two sessions in a row without a commit still stop the card as a failure; four 'continue' then 'done' goes through without the owner.
   - **Did:** Ran packages/server/test/builder-sessions.test.ts.
   - **Mocked:** A stand-in AI and a local code host, as in the tests.
   - **Saw:** Both tests passed. One asserts the card ends in Backlog as failed with 'added nothing'; the other that four 'continue' then 'done' ends in Review with a pull request and no question.
   - **Verdict:** Proven
7. The card's status line and history count sessions out of five.
   - **Did:** Added started and four session notes to demo card #47 and opened it; ran card-view.test.ts after fixing the counter.
   - **Mocked:** The session notes on #47 were written by hand.
   - **Saw:** 'Building, session 5 of 5', and the history reads 'Session 1 of 5 done' to 'Session 4 of 5 done'. Before the fix the page's limit was 3.
     ![](issue-987-check-session-5-of-5.png)
     ![](issue-987-check-history-of-5.png)
   - **Verdict:** Proven
8. The words about sessions on the Factory page say five in English, Italian and German.
   - **Did:** Opened the paused card in the three browser languages, and How it builds, Build.
   - **Saw:** 'five sessions', 'cinque sessioni', 'fünf Sitzungen'; the Build step says 'Up to 5 sessions' and that an early stop is sent straight on.
     ![](issue-987-check-paused-en.png)
     ![](issue-987-check-paused-it.png)
     ![](issue-987-check-paused-de.png)
     ![](issue-987-check-build-step.png)
   - **Verdict:** Proven
9. The guide, the meaning of 'continue' and the decision record say to build everything, and nothing invites stopping.
   - **Did:** Read the diff of board.md, endings.ts, prompts.ts and decision 0008, searched the skills and prompts for the old wording, and checked the demo project reads the new guide.
   - **Saw:** The lines about a long session, a heavy context, a fresh conversation and three sessions are gone. 'continue' now says a long build or a full context is no reason. Decision 0008 has a section on five sessions and why. No checklist or new check was added.
   - **Verdict:** Proven
10. Going on in the same conversation also works with Codex.
   - **Verdict:** Not proven: Codex is not installed on this computer. The code resumes a Codex thread for a later session, but it was not run.
   - **Look at:** A card with more than one session while Codex is the AI
   - **Try it:** With Codex chosen as the AI, let a long card run past its first session.
   - **Should see:** 'Session 1 of 5 done', then it carries on from where it was and finishes.

## Feature check limited

Codex is not installed here, and no card long enough to fill the AI's memory could be run in the time. Everything else was tried, with the real Claude where it matters.

## Next step

Nobody has seen it on a really long card or with Codex. If it goes wrong there, a card stops with Continue as it does today; look at your next big card after it is built.

<!-- software-factory:check {"promises":[{"promise":"Bolt builds the whole plan in one go and finishes when every step is built.","verdict":"proven","did":"Made card #914 with seven small steps in the demo project, moved it to To do and switched Bolt on with the real AI.","saw":"All seven files were built, one commit each, with no 'Session n of 5 done' note, so one session. The card went on to Review.","screenshots":["factory/runs/issue-987-check-trial-done.png"]},{"promise":"A long card that fills Bolt's memory is still built in one go, with the run file kept up to date and read again after a summary.","verdict":"not-proven","why":"Only small made-up cards could be run in the time: none was long enough to fill the context. The guide's text says it; how the real AI behaves on a long card was not seen.","doubts":[1],"look_at":"The next card with many steps","try_it":"Move a card with six or more real steps to To do and open its Activity tab when it is done.","should_see":"Every step built, and no 'Session 1 of 5 done' line, or only one or two before it finishes by itself."},{"promise":"If Bolt stops early with nothing wrong, Kobble sends it straight on without asking.","verdict":"proven","did":"Card #913 with the real AI, asked to end with 'continue' after each of its first two files.","saw":"Activity showed 'Session 1 of 5 done', the card's notes then 'Session 2 of 5 done', and the third session finished it: 'Card #913 is finished ... over three turns.' No question to the owner.","screenshots":["factory/runs/issue-987-check-session-2.png"]},{"promise":"A later session of the same job goes on in the same conversation with a short message; a new job gets the whole prompt.","verdict":"proven","did":"Read the Claude transcript of #913's real run, and ran packages/server/test/builder-sessions.test.ts.","saw":"Sessions 2 and 3 are in session 1's transcript file and begin '## Go on: card #913 ... Read the run file first' (3,711 characters against 7,684 for the first). The test asserts the same, and that after Continue the first session gets the whole prompt.","doubts":[2]},{"promise":"At most five sessions in a row; after the fifth the card stops grey with Continue, which gives five more.","verdict":"proven","did":"Ran builder-sessions.test.ts and opened the demo's paused card #56 on the Factory page.","saw":"The test 'a builder still not finished after 5 sessions stops' passed: stopped as out of sessions, nothing pushed, and going on gave five more. #56 shows a grey Paused card: 'It used its five sessions and is not finished yet. Continue gives it five more.'","mocked":"Card #56 is a made-up paused card of the demo.","screenshots":["factory/runs/issue-987-check-paused-en.png"]},{"promise":"Two sessions in a row without a commit still stop the card as a failure; four 'continue' then 'done' goes through without the owner.","verdict":"proven","did":"Ran packages/server/test/builder-sessions.test.ts.","saw":"Both tests passed. One asserts the card ends in Backlog as failed with 'added nothing'; the other that four 'continue' then 'done' ends in Review with a pull request and no question.","mocked":"A stand-in AI and a local code host, as in the tests."},{"promise":"The card's status line and history count sessions out of five.","verdict":"proven","did":"Added started and four session notes to demo card #47 and opened it; ran card-view.test.ts after fixing the counter.","saw":"'Building, session 5 of 5', and the history reads 'Session 1 of 5 done' to 'Session 4 of 5 done'. Before the fix the page's limit was 3.","mocked":"The session notes on #47 were written by hand.","screenshots":["factory/runs/issue-987-check-session-5-of-5.png","factory/runs/issue-987-check-history-of-5.png"]},{"promise":"The words about sessions on the Factory page say five in English, Italian and German.","verdict":"proven","did":"Opened the paused card in the three browser languages, and How it builds, Build.","saw":"'five sessions', 'cinque sessioni', 'fünf Sitzungen'; the Build step says 'Up to 5 sessions' and that an early stop is sent straight on.","screenshots":["factory/runs/issue-987-check-paused-en.png","factory/runs/issue-987-check-paused-it.png","factory/runs/issue-987-check-paused-de.png","factory/runs/issue-987-check-build-step.png"]},{"promise":"The guide, the meaning of 'continue' and the decision record say to build everything, and nothing invites stopping.","verdict":"proven","did":"Read the diff of board.md, endings.ts, prompts.ts and decision 0008, searched the skills and prompts for the old wording, and checked the demo project reads the new guide.","saw":"The lines about a long session, a heavy context, a fresh conversation and three sessions are gone. 'continue' now says a long build or a full context is no reason. Decision 0008 has a section on five sessions and why. No checklist or new check was added."},{"promise":"Going on in the same conversation also works with Codex.","verdict":"not-proven","why":"Codex is not installed on this computer. The code resumes a Codex thread for a later session, but it was not run.","doubts":[3],"look_at":"A card with more than one session while Codex is the AI","try_it":"With Codex chosen as the AI, let a long card run past its first session.","should_see":"'Session 1 of 5 done', then it carries on from where it was and finishes."}],"limited":"Codex is not installed here, and no card long enough to fill the AI's memory could be run in the time. Everything else was tried, with the real Claude where it matters.","next_step":{"answer":"safe","say":"Nobody has seen it on a really long card or with Codex. If it goes wrong there, a card stops with Continue as it does today; look at your next big card after it is built."},"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
