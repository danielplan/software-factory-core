# Feature check of card #1000

<!-- prettier-ignore-start -->

# Five stages in the sidebar, Mimic plans its own tests, and Parcel keeps the next version ready to ship

**Built**
- The sidebar shows Signals, Planning, Factory, Testing and Shipping, in English, German and Italian; old addresses lead to the new places.
- Testing: Mimic plans a run from an optional question, you change it in words and send it in; personas live on the same page.
- Shipping: Parcel keeps the next version ready, and the project's GitHub release workflows show as steps.
- Looking back at how a card was built is part of the factory, with one switch in Settings.

**Checked:** in the running copy with the real AI. Releases were shown with a stand-in for GitHub. Every page in three languages at 1440, 1280 and 390. The related tests pass.

**Noticed (not changed)**
- Settings, Advanced: "Looking back" is the last card; the sketch drew it first.
- A persona Mimic suggests shows a town under its name where the others show a role.
- Italian, a test's line reads "su l'app" (on main too).
- A link `/factory?card=44` does not open the card (on main too).
- Some texts on Settings, Advanced stay in English in German and Italian.
- The demo shop only shows "The data could not be loaded", so test runs in the demo cannot get past its first page.
- The product has no example settings file for `packages/server/.env` or `packages/dashboard/.env`.

**Made in the demo project:** card #916 (built and merged), a persona "Henrike", tests T-0004 to T-0006 with their signals, and one looking-back finding.

## Proof

Not proven: promises 13, 19.

1. The sidebar shows Home, System and the five stages under Work, each in its colour, with no Customers group; the open page is a grey row; the German and Italian names are nouns; items are still explorations and signals.
   - **Did:** Opened the pages in English, German and Italian and looked at the sidebar.
   - **Saw:** Signals, Planning, Factory, Testing, Shipping (Signale, Planung, Fabrik, Tests, Auslieferung; Segnali, Pianificazione, Fabbrica, Test, Rilascio), pink to green; Planning offers 'New exploration'.
     ![](issue-1000-check-testing.png)
     ![](issue-1000-check-planning.png)
   - **Verdict:** Proven
2. Old addresses lead to the new places, also with an id behind them.
   - **Did:** Typed /explorations/X-1, /releases, /retrospectives and /personas/mia; ran the routes tests (packages/dashboard/test/routes.test.ts) for the other forms.
   - **Saw:** They led to /planning/X-1, /shipping, /factory and /testing/persona/mia.
   - **Verdict:** Proven
3. Testing has a field and Plan a run; the plan opens in place with each person's days and times, can be changed in words or cancelled, and nothing is kept or run until it is sent in.
   - **Did:** Planned without a question, changed it in words, reloaded; planned again and pressed Cancel; sent runs in.
   - **Saw:** Days such as 'Mon 9:40, sits down with coffee and the list from the wall'; the change was applied ('Only Noah…'); after reload and after Cancel there was no plan and no new test.
     ![](issue-1000-check-plan-changed.png)
   - **Verdict:** Proven
4. From a project with no persona, a plan without a question suggests one marked new, added only on Send them in; the days and the signals then show.
   - **Did:** Moved the demo's personas away, planned, looked at the files, sent the plan in and opened the test.
   - **Mocked:** The demo's personas were set aside and put back.
   - **Saw:** 'Henrike, New persona'; not saved before sending, saved after. The test showed days with pictures, 2 bugs, 1 idea and 1 question, and Signals went up.
     ![](issue-1000-check-newpersona.png)
     ![](issue-1000-check-testpage.png)
   - **Verdict:** Proven
5. Mimic behaves like a person, not like a tester, in ordinary days.
   - **Did:** Read the diaries of three runs with the real AI.
   - **Saw:** 'Pressed Try again twice in a hurry, then a child came in with a nosebleed'; comes back in a new tab; gives up and phones the supplier. No tour of features (the demo app only showed an error, so there was little to use).
   - **Verdict:** Proven
6. With a question the days stay ordinary; the test has the question as title and one sentence as answer, and says so when the days did not show it. Several people are one test with each one's days.
   - **Did:** Ran one test with a question for Noah and one with Bruno and Noah together.
   - **Saw:** Title 'Can people tell what their order will cost them in the end?' with 'The days didn't show it.'; the two-person test showed both people's days under one answer.
     ![](issue-1000-check-answer.png)
     ![](issue-1000-check-two-run.png)
   - **Verdict:** Proven
7. Personas are on the Testing page; one opens in a side panel with who they are, their tests, Test with and Change; older tests still open.
   - **Did:** Opened Mia, pressed Test with Mia, opened the old test T-0001.
   - **Saw:** Panel with her line, three tests and both buttons; Test with Mia put her in the field; the old test showed its days, bug and Test again.
     ![](issue-1000-check-persona.png)
     ![](issue-1000-check-testwith.png)
   - **Verdict:** Proven
8. What stays about tests: only on this computer, up to three at once and one per persona, why a test cannot run, and Sprocket starting a test.
   - **Did:** Read and ran packages/server/test/test-runs.test.ts, testing.test.ts and support-tools.test.ts; saw two runs going through on the copy's own app.
   - **Saw:** 'several tests run at once, a few at a time', 'one at a time for each', 'a test that cannot run says why' and 'Sprocket hands work on' pass.
   - **Verdict:** Proven
9. Parcel packs the next version with number, reason and notes in three languages, shows it at once, packs again after a new merge (several merges once), and keeps a typed number and a wish about the notes.
   - **Did:** On Shipping: asked 'Say more about the first one', typed 0.7.9 then 0.9.0, added a merge and reloaded.
   - **Mocked:** A stand-in for GitHub gave the tags, past releases and merged requests; Parcel's AI was real.
   - **Saw:** The first note grew; 0.7.9 was refused ('must be higher than 0.8.0'); after the merge the page showed 'Parcel is packing what was merged…' with 0.9.0 kept, then three notes with the longer first one. German and Italian notes shown.
     ![](issue-1000-check-repacking.png)
     ![](issue-1000-check-repacked.png)
   - **Verdict:** Proven
10. Without an answer from the AI the number and notes come from the cards; what ships is what was shown; the version is raised by a pull request; Parcel never ships by itself.
   - **Did:** Read and ran releases-packing.test.ts, releases.test.ts and release-raises-version.test.ts; in the page, nothing shipped until Ship was pressed.
   - **Saw:** 'when Parcel cannot judge, the next patch and the cards' notes can still ship' and 'what changed since the page showed it is not shipped' pass.
   - **Verdict:** Proven
11. Shipping keeps what Releases did: merged requests with links, what happens on shipping, past versions with two main things, the latest six then Show all, nothing to ship with no button, and the project's own release step with its lines and Run again.
   - **Did:** Opened both folded lists, Show all, shipped a version with a release.after step set, and looked at the empty state.
   - **Mocked:** Stand-in for GitHub; a release step added to the demo's factory.json, failing for lack of a real tag.
   - **Saw:** #21 and #22 listed; '2 steps'; six past versions then all nine; 'The project's release hook' failed with its lines and Run again; 'Nothing new to ship'.
     ![](issue-1000-check-folded.png)
     ![](issue-1000-check-hook.png)
     ![](issue-1000-check-twoflows.png)
   - **Verdict:** Proven
12. Rolling out shows as a step under each GitHub workflow's name: running, done, failed with its lines, a link and Run again, a reason when it may not run again, none without a workflow.
   - **Did:** Shipped, then set the run to failed, pressed Run again, then showed one done and one failed that may not run again.
   - **Mocked:** A stand-in answered for GitHub; reading the runs from GitHub itself is covered only by release-runs.test.ts.
   - **Saw:** '0.9.0 is on its way', 'is released, but not on the server' with the log line and Run again, running again, then 'Your sign-in may not run it again: run it on GitHub.'
     ![](issue-1000-check-running.png)
     ![](issue-1000-check-failed.png)
     ![](issue-1000-check-twoflows.png)
   - **Verdict:** Proven
13. A real release with a real GitHub workflow in a trial repository: running, done, failed and Run again.
   - **Verdict:** Not proven: The copy has no GitHub and no trial repository to push to; only a stand-in was used.
   - **Look at:** Shipping at your next real release
   - **Try it:** Ship a version in a project whose GitHub workflow starts from a release, and watch Shipping.
   - **Should see:** The workflow listed under its name, turning from running to done, or showing why it failed with Run again.
14. A card goes to Done and what looking back found is on it and in Signals; nothing found shows nothing.
   - **Did:** Built and merged card #916 with the real builder; waited for two looking-back passes.
   - **Mocked:** The odd run was made up in the demo's run list; looking back and its AI were real.
   - **Saw:** First pass: nothing shown. After one odd run was added: 'One thing went oddly while it was built' with Signal S-0021, which opens in Signals.
     ![](issue-1000-check-nothing-found.png)
     ![](issue-1000-check-lookback.png)
     ![](issue-1000-check-signal.png)
   - **Verdict:** Proven
15. Settings, Advanced, Looking back says what it does in one sentence with one switch; it is off for a project that never had Retrospectives, and Kobble's own findings then stay in Signals.
   - **Did:** Opened the setting, switched it on, reloaded, switched it off; checked where the finding went.
   - **Saw:** Off at first; stayed on after reload; with it off the finding about Kobble went to Signals. The switched-on path is covered by looking-back.test.ts.
     ![](issue-1000-check-settings.png)
   - **Verdict:** Proven
16. A project keeps the switch as it had it, and findings waiting on the old page become signals once.
   - **Did:** Ran the upgrade step for this on a copy of Kobble's own factory settings, twice; ran looking-back.test.ts and upgrade-looking-back.test.ts.
   - **Saw:** Retrospectives left the company file, looking-back.json kept the switch on, the second run changed nothing; 'findings still waiting from the old page become signals once' passes. The whole upgrade command was not run.
   - **Verdict:** Proven
17. Parcel is a kobold with a violet courier cap, in the sidebar, the row of faces and the list of kobolds; an opened card shows what looking back found.
   - **Did:** Opened the kobolds list and card #916.
   - **Saw:** 'Parcel keeps the next release ready' in the list and the faces; the finding on the card.
     ![](issue-1000-check-parcel.png)
     ![](issue-1000-check-lookback.png)
   - **Verdict:** Proven
18. Empty, loading, long words and phone width work, in all three languages, also for Shipping's ready, on-its-way, failed and nothing-to-ship screens.
   - **Did:** Loaded every page at 1440, 1280 and 390 in English, German and Italian; looked at Shipping's states, with a long log line on the failed one.
   - **Mocked:** Stand-in for GitHub for the ready, running and failed states.
   - **Saw:** No sideways overflow and no console errors; long lines wrap on the phone.
     ![](issue-1000-check-failed-de-390.png)
     ![](issue-1000-check-running-it-390.png)
     ![](issue-1000-check-nothing-de-390.png)
     ![](issue-1000-check-shipping-de-390.png)
   - **Verdict:** Proven
19. The try-out for Mimic: at least three of four planted faults found in five runs without a question, no run reads like a tour, and better than today's skill.
   - **Verdict:** Not proven: I did not repeat it. The builder reports 4 of 4 against 2 of 4, with days cut to two, habits added after seeing the misses and no second app.
   - **Look at:** Whether Mimic finds everyday faults in an app it has not seen
   - **Try it:** In a project with a working app, press Plan a run on Testing and send the run in.
   - **Should see:** Days that read like a real person's, with real faults found as signals.

## Feature check limited

The copy has no real GitHub, so rolling out was only shown with a stand-in; Mimic's try-out with planted faults was not repeated.

## Not checked

- The whole upgrade command on a real project (only its looking-back step).
- Test runs against a working app: the demo shop only shows a loading error.

## Next step

Everything was seen working except a roll-out by real GitHub, and I did not repeat Mimic's trial with planted faults. Look at the Shipping page at your next release: if it is wrong there, the steps or their state would show wrongly.

<!-- software-factory:check {"promises":[{"promise":"The sidebar shows Home, System and the five stages under Work, each in its colour, with no Customers group; the open page is a grey row; the German and Italian names are nouns; items are still explorations and signals.","verdict":"proven","did":"Opened the pages in English, German and Italian and looked at the sidebar.","saw":"Signals, Planning, Factory, Testing, Shipping (Signale, Planung, Fabrik, Tests, Auslieferung; Segnali, Pianificazione, Fabbrica, Test, Rilascio), pink to green; Planning offers 'New exploration'.","screenshots":["factory/runs/issue-1000-check-testing.png","factory/runs/issue-1000-check-planning.png"]},{"promise":"Old addresses lead to the new places, also with an id behind them.","verdict":"proven","did":"Typed /explorations/X-1, /releases, /retrospectives and /personas/mia; ran the routes tests (packages/dashboard/test/routes.test.ts) for the other forms.","saw":"They led to /planning/X-1, /shipping, /factory and /testing/persona/mia."},{"promise":"Testing has a field and Plan a run; the plan opens in place with each person's days and times, can be changed in words or cancelled, and nothing is kept or run until it is sent in.","verdict":"proven","did":"Planned without a question, changed it in words, reloaded; planned again and pressed Cancel; sent runs in.","saw":"Days such as 'Mon 9:40, sits down with coffee and the list from the wall'; the change was applied ('Only Noah…'); after reload and after Cancel there was no plan and no new test.","screenshots":["factory/runs/issue-1000-check-plan-changed.png"]},{"promise":"From a project with no persona, a plan without a question suggests one marked new, added only on Send them in; the days and the signals then show.","verdict":"proven","did":"Moved the demo's personas away, planned, looked at the files, sent the plan in and opened the test.","saw":"'Henrike, New persona'; not saved before sending, saved after. The test showed days with pictures, 2 bugs, 1 idea and 1 question, and Signals went up.","mocked":"The demo's personas were set aside and put back.","screenshots":["factory/runs/issue-1000-check-newpersona.png","factory/runs/issue-1000-check-testpage.png"]},{"promise":"Mimic behaves like a person, not like a tester, in ordinary days.","verdict":"proven","did":"Read the diaries of three runs with the real AI.","saw":"'Pressed Try again twice in a hurry, then a child came in with a nosebleed'; comes back in a new tab; gives up and phones the supplier. No tour of features (the demo app only showed an error, so there was little to use)."},{"promise":"With a question the days stay ordinary; the test has the question as title and one sentence as answer, and says so when the days did not show it. Several people are one test with each one's days.","verdict":"proven","did":"Ran one test with a question for Noah and one with Bruno and Noah together.","saw":"Title 'Can people tell what their order will cost them in the end?' with 'The days didn't show it.'; the two-person test showed both people's days under one answer.","screenshots":["factory/runs/issue-1000-check-answer.png","factory/runs/issue-1000-check-two-run.png"]},{"promise":"Personas are on the Testing page; one opens in a side panel with who they are, their tests, Test with and Change; older tests still open.","verdict":"proven","did":"Opened Mia, pressed Test with Mia, opened the old test T-0001.","saw":"Panel with her line, three tests and both buttons; Test with Mia put her in the field; the old test showed its days, bug and Test again.","screenshots":["factory/runs/issue-1000-check-persona.png","factory/runs/issue-1000-check-testwith.png"]},{"promise":"What stays about tests: only on this computer, up to three at once and one per persona, why a test cannot run, and Sprocket starting a test.","verdict":"proven","did":"Read and ran packages/server/test/test-runs.test.ts, testing.test.ts and support-tools.test.ts; saw two runs going through on the copy's own app.","saw":"'several tests run at once, a few at a time', 'one at a time for each', 'a test that cannot run says why' and 'Sprocket hands work on' pass."},{"promise":"Parcel packs the next version with number, reason and notes in three languages, shows it at once, packs again after a new merge (several merges once), and keeps a typed number and a wish about the notes.","verdict":"proven","did":"On Shipping: asked 'Say more about the first one', typed 0.7.9 then 0.9.0, added a merge and reloaded.","saw":"The first note grew; 0.7.9 was refused ('must be higher than 0.8.0'); after the merge the page showed 'Parcel is packing what was merged…' with 0.9.0 kept, then three notes with the longer first one. German and Italian notes shown.","mocked":"A stand-in for GitHub gave the tags, past releases and merged requests; Parcel's AI was real.","doubts":[2],"screenshots":["factory/runs/issue-1000-check-repacking.png","factory/runs/issue-1000-check-repacked.png"]},{"promise":"Without an answer from the AI the number and notes come from the cards; what ships is what was shown; the version is raised by a pull request; Parcel never ships by itself.","verdict":"proven","did":"Read and ran releases-packing.test.ts, releases.test.ts and release-raises-version.test.ts; in the page, nothing shipped until Ship was pressed.","saw":"'when Parcel cannot judge, the next patch and the cards' notes can still ship' and 'what changed since the page showed it is not shipped' pass."},{"promise":"Shipping keeps what Releases did: merged requests with links, what happens on shipping, past versions with two main things, the latest six then Show all, nothing to ship with no button, and the project's own release step with its lines and Run again.","verdict":"proven","did":"Opened both folded lists, Show all, shipped a version with a release.after step set, and looked at the empty state.","saw":"#21 and #22 listed; '2 steps'; six past versions then all nine; 'The project's release hook' failed with its lines and Run again; 'Nothing new to ship'.","mocked":"Stand-in for GitHub; a release step added to the demo's factory.json, failing for lack of a real tag.","screenshots":["factory/runs/issue-1000-check-folded.png","factory/runs/issue-1000-check-hook.png","factory/runs/issue-1000-check-twoflows.png"]},{"promise":"Rolling out shows as a step under each GitHub workflow's name: running, done, failed with its lines, a link and Run again, a reason when it may not run again, none without a workflow.","verdict":"proven","did":"Shipped, then set the run to failed, pressed Run again, then showed one done and one failed that may not run again.","saw":"'0.9.0 is on its way', 'is released, but not on the server' with the log line and Run again, running again, then 'Your sign-in may not run it again: run it on GitHub.'","mocked":"A stand-in answered for GitHub; reading the runs from GitHub itself is covered only by release-runs.test.ts.","screenshots":["factory/runs/issue-1000-check-running.png","factory/runs/issue-1000-check-failed.png","factory/runs/issue-1000-check-twoflows.png"]},{"promise":"A real release with a real GitHub workflow in a trial repository: running, done, failed and Run again.","verdict":"not-proven","why":"The copy has no GitHub and no trial repository to push to; only a stand-in was used.","doubts":[1],"look_at":"Shipping at your next real release","try_it":"Ship a version in a project whose GitHub workflow starts from a release, and watch Shipping.","should_see":"The workflow listed under its name, turning from running to done, or showing why it failed with Run again."},{"promise":"A card goes to Done and what looking back found is on it and in Signals; nothing found shows nothing.","verdict":"proven","did":"Built and merged card #916 with the real builder; waited for two looking-back passes.","saw":"First pass: nothing shown. After one odd run was added: 'One thing went oddly while it was built' with Signal S-0021, which opens in Signals.","mocked":"The odd run was made up in the demo's run list; looking back and its AI were real.","doubts":[3],"screenshots":["factory/runs/issue-1000-check-nothing-found.png","factory/runs/issue-1000-check-lookback.png","factory/runs/issue-1000-check-signal.png"]},{"promise":"Settings, Advanced, Looking back says what it does in one sentence with one switch; it is off for a project that never had Retrospectives, and Kobble's own findings then stay in Signals.","verdict":"proven","did":"Opened the setting, switched it on, reloaded, switched it off; checked where the finding went.","saw":"Off at first; stayed on after reload; with it off the finding about Kobble went to Signals. The switched-on path is covered by looking-back.test.ts.","screenshots":["factory/runs/issue-1000-check-settings.png"]},{"promise":"A project keeps the switch as it had it, and findings waiting on the old page become signals once.","verdict":"proven","did":"Ran the upgrade step for this on a copy of Kobble's own factory settings, twice; ran looking-back.test.ts and upgrade-looking-back.test.ts.","saw":"Retrospectives left the company file, looking-back.json kept the switch on, the second run changed nothing; 'findings still waiting from the old page become signals once' passes. The whole upgrade command was not run.","doubts":[4]},{"promise":"Parcel is a kobold with a violet courier cap, in the sidebar, the row of faces and the list of kobolds; an opened card shows what looking back found.","verdict":"proven","did":"Opened the kobolds list and card #916.","saw":"'Parcel keeps the next release ready' in the list and the faces; the finding on the card.","screenshots":["factory/runs/issue-1000-check-parcel.png","factory/runs/issue-1000-check-lookback.png"]},{"promise":"Empty, loading, long words and phone width work, in all three languages, also for Shipping's ready, on-its-way, failed and nothing-to-ship screens.","verdict":"proven","did":"Loaded every page at 1440, 1280 and 390 in English, German and Italian; looked at Shipping's states, with a long log line on the failed one.","saw":"No sideways overflow and no console errors; long lines wrap on the phone.","mocked":"Stand-in for GitHub for the ready, running and failed states.","doubts":[6],"screenshots":["factory/runs/issue-1000-check-failed-de-390.png","factory/runs/issue-1000-check-running-it-390.png","factory/runs/issue-1000-check-nothing-de-390.png","factory/runs/issue-1000-check-shipping-de-390.png"]},{"promise":"The try-out for Mimic: at least three of four planted faults found in five runs without a question, no run reads like a tour, and better than today's skill.","verdict":"not-proven","why":"I did not repeat it. The builder reports 4 of 4 against 2 of 4, with days cut to two, habits added after seeing the misses and no second app.","doubts":[5],"look_at":"Whether Mimic finds everyday faults in an app it has not seen","try_it":"In a project with a working app, press Plan a run on Testing and send the run in.","should_see":"Days that read like a real person's, with real faults found as signals."}],"limited":"The copy has no real GitHub, so rolling out was only shown with a stand-in; Mimic's try-out with planted faults was not repeated.","not_checked":["The whole upgrade command on a real project (only its looking-back step).","Test runs against a working app: the demo shop only shows a loading error."],"next_step":{"answer":"safe","say":"Everything was seen working except a roll-out by real GitHub, and I did not repeat Mimic's trial with planted faults. Look at the Shipping page at your next release: if it is wrong there, the steps or their state would show wrongly."},"try_it":{"open":"/testing"}} -->

<!-- prettier-ignore-end -->
