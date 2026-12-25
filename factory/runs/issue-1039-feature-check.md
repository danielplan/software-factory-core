# Feature check of card #1039

<!-- prettier-ignore-start -->

A test run whose temporary folder is inside a project with a factory now uses the computer's normal temporary folder, says so in one line, and goes on. This fixes the cause of the hang: the tests' folder moves outside, so a test no longer finds the project's own factory above its files. There is nothing on screen, so I checked it by reading the change and running the tests on Linux.

## Proof

It works as intended: all 7 promises proven.

1. A test run with its temporary folder inside a project with a factory uses a folder outside it by itself, and goes on.
   - **Did:** Ran npm run test:file on packages/server/test/prototypes.test.ts with the temporary folder set to factory/scratch/tmp (relative and absolute), through a link into it, to a folder not there yet, to the copy's top folder, and with only TEMP and TMP set. Also ran test-temp-folder.test.ts.
   - **Saw:** Every run used /tmp instead and passed 10 of 10. The test 'a run with its temporary folder inside a project, directly / through a link, uses one outside' passed. From inside factory/scratch/tmp the project's factory is found, from /tmp none is.
   - **Verdict:** Proven
2. One line at the start of such a run says which folder it uses instead, and a run with a folder outside says nothing.
   - **Did:** Ran the one-file command and the full-run script (filtered to the card's test) with the temporary folder inside, and the one-file command with the normal one.
   - **Saw:** Inside: one line, "The tests' temporary folder …/factory/scratch/tmp is inside a project with a factory: they use /tmp instead." The full run said it once. With the normal folder there was no line.
   - **Verdict:** Proven
3. A run with another temporary folder outside a project keeps that one.
   - **Did:** Read and ran test-temp-folder.test.ts, test 'a run with its temporary folder outside a project keeps it, and says nothing'.
   - **Saw:** Passed: the programs the test starts get a folder inside the named one, and nothing is said.
   - **Verdict:** Proven
4. Everything the tests start gets the same folder, and it is removed at the end.
   - **Did:** Ran test-temp-folder.test.ts (9 of 9) and compared /tmp and /var/tmp before and after the prototype runs.
   - **Saw:** The test asserts that a started program gets the run's folder outside the project and that the folder is gone afterwards. No test run folder was left behind.
   - **Verdict:** Proven
5. prototypes.test.ts with TMPDIR in factory/scratch/ passes, takes no longer than usual, and leaves no copy and no program behind.
   - **Did:** Timed the file with TMPDIR=factory/scratch/tmp and with the normal folder, and compared the neighbouring folders and git worktrees before and after.
   - **Saw:** 10 of 10 both times, 0.82 s against 0.87 s. No new copy or worktree, and the setup's check for programs left running reported none. In the named folder there was only npm's own node-compile-cache.
   - **Verdict:** Proven
6. How the computer's normal temporary folder is found on macOS and Windows is covered by a test of that choice.
   - **Did:** Read and ran test-temp-folder.test.ts, test 'the computer's normal temporary folder, whatever TMPDIR, TEMP and TMP name', and read scripts/test-temp.ts.
   - **Saw:** Passed: it asserts macOS uses the user's own folder then /tmp (only /tmp when the system gives none), and Windows the user's AppData Local Temp then the system's Temp, ignoring TMPDIR, TEMP and TMP.
   - **Verdict:** Proven: Nothing was run on a real macOS or Windows computer; the agreed plan asks for this test there.
7. No new line is needed in the lessons or in an agent's page: the setup does it.
   - **Did:** Read the branch's changes.
   - **Saw:** No lessons or agent page changed. The only documentation change is a short note of the rule in the repository conventions page.
   - **Verdict:** Proven

## Next step

Tests run with their temporary folder inside the project now move to the computer's normal one and finish as fast as usual. This was run on Linux; macOS and Windows are covered by a test only, as agreed.

<!-- software-factory:check {"promises":[{"promise":"A test run with its temporary folder inside a project with a factory uses a folder outside it by itself, and goes on.","verdict":"proven","did":"Ran npm run test:file on packages/server/test/prototypes.test.ts with the temporary folder set to factory/scratch/tmp (relative and absolute), through a link into it, to a folder not there yet, to the copy's top folder, and with only TEMP and TMP set. Also ran test-temp-folder.test.ts.","saw":"Every run used /tmp instead and passed 10 of 10. The test 'a run with its temporary folder inside a project, directly / through a link, uses one outside' passed. From inside factory/scratch/tmp the project's factory is found, from /tmp none is."},{"promise":"One line at the start of such a run says which folder it uses instead, and a run with a folder outside says nothing.","verdict":"proven","did":"Ran the one-file command and the full-run script (filtered to the card's test) with the temporary folder inside, and the one-file command with the normal one.","saw":"Inside: one line, \"The tests' temporary folder …/factory/scratch/tmp is inside a project with a factory: they use /tmp instead.\" The full run said it once. With the normal folder there was no line."},{"promise":"A run with another temporary folder outside a project keeps that one.","verdict":"proven","did":"Read and ran test-temp-folder.test.ts, test 'a run with its temporary folder outside a project keeps it, and says nothing'.","saw":"Passed: the programs the test starts get a folder inside the named one, and nothing is said."},{"promise":"Everything the tests start gets the same folder, and it is removed at the end.","verdict":"proven","did":"Ran test-temp-folder.test.ts (9 of 9) and compared /tmp and /var/tmp before and after the prototype runs.","saw":"The test asserts that a started program gets the run's folder outside the project and that the folder is gone afterwards. No test run folder was left behind."},{"promise":"prototypes.test.ts with TMPDIR in factory/scratch/ passes, takes no longer than usual, and leaves no copy and no program behind.","verdict":"proven","did":"Timed the file with TMPDIR=factory/scratch/tmp and with the normal folder, and compared the neighbouring folders and git worktrees before and after.","saw":"10 of 10 both times, 0.82 s against 0.87 s. No new copy or worktree, and the setup's check for programs left running reported none. In the named folder there was only npm's own node-compile-cache."},{"promise":"How the computer's normal temporary folder is found on macOS and Windows is covered by a test of that choice.","verdict":"proven","why":"Nothing was run on a real macOS or Windows computer; the agreed plan asks for this test there.","did":"Read and ran test-temp-folder.test.ts, test 'the computer's normal temporary folder, whatever TMPDIR, TEMP and TMP name', and read scripts/test-temp.ts.","saw":"Passed: it asserts macOS uses the user's own folder then /tmp (only /tmp when the system gives none), and Windows the user's AppData Local Temp then the system's Temp, ignoring TMPDIR, TEMP and TMP.","doubts":[1]},{"promise":"No new line is needed in the lessons or in an agent's page: the setup does it.","verdict":"proven","did":"Read the branch's changes.","saw":"No lessons or agent page changed. The only documentation change is a short note of the rule in the repository conventions page."}],"next_step":{"answer":"ready","say":"Tests run with their temporary folder inside the project now move to the computer's normal one and finish as fast as usual. This was run on Linux; macOS and Windows are covered by a test only, as agreed."}} -->

<!-- prettier-ignore-end -->
