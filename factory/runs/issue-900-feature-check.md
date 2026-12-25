# Feature check of card #900

<!-- prettier-ignore-start -->

# #900 Review always shows whether auto-merge is on, and Merge all goes

**What was built**
- A pill at the head of Review says "Auto-merge on" or "Auto-merge off" and holds the switch. One line under the column's name says what waits there.
- The settings menu, Merge all, its route and its words are gone. Merge on one card stays.
- The pill is the same setting as in Settings and on the map.
- Fixed on the way: Settings showed "Merge it at once" while the setting was off.
- The step text on the map and the note on a card now say "Auto-merge" instead of "Merge by itself".

**How to try it**
Open the Factory page, flip the switch at the head of Review, then look at Settings → AI models → Builder, and at How it builds → Everything proven?.

**What a team has to do:** nothing.

**Checked** in the running page on the demo board: on and off, with cards and with none; the switch from the board, Settings and the map; a failed save; Merge on one card; English, German and Italian at widths from 320 to 1920. The merge-step, merge-button, merge-switch and choice-shown tests pass.

**Noticed** (all there before this card)
- In Italian at laptop width, "Come costruisce" is cut off at the head of Building.
- In German at phone width, the Stuck box scrolls the page sideways.
- Home's "Open" links use `?card=`, but the Factory page reads `?open=`.

## Proof

It works as intended: all 7 promises proven.

1. The Factory page always says whether auto-merge is on or off, without opening anything: a pill at the head of Review with the words and the switch, light green when on, white and grey when off.
   - **Did:** Opened the Factory page, switched the pill off and on, with ten cards in Review and with none.
   - **Saw:** "Auto-merge off" on a white pill with a grey switch; after one press "Auto-merge on" on a light green pill with a green switch.
     ![](issue-900-check2-first.png)
     ![](issue-900-check2-on.png)
   - **Verdict:** Proven
2. One line under the column's name says what waits there, for on, on with nothing in Review, and off.
   - **Did:** Switched on and off with ten cards, then emptied Review and switched again.
   - **Mocked:** For the empty column only, the page's answer had its Review cards removed in the browser.
   - **Saw:** On: "Proven cards merge by themselves. These need you." On and empty: "Proven cards merge by themselves." Off: "Every card waits for your Merge."
     ![](issue-900-check2-empty-on.png)
     ![](issue-900-check2-empty-off.png)
   - **Verdict:** Proven
3. Merge all and the settings menu are gone.
   - **Did:** Looked at the head of Review, on and off, and searched the page for a settings button and for Merge all.
   - **Saw:** Only the name, the count and the pill; no settings icon and no Merge all.
     ![](issue-900-check2-on.png)
   - **Verdict:** Proven
4. Merge stays in the opened card and works, with everything proven and with something open.
   - **Did:** Opened #902 (all proven) and pressed Merge; opened #903 (two not seen), pressed Merge, then Merge anyway. First against the real server, then with a stand-in success.
   - **Mocked:** A made-up pull request on the two cards and a made-up success answer to Merge; no real merge into main was made. The merge tests pass.
   - **Saw:** #902 sent the merge at once; #903 first asked "Not everything on this card was seen working. Merge it anyway?" and then sent it with "anyway". The real server answered "#902 has no pull request ready to merge."; with the stand-in success both cards said Merged and the button went away.
     ![](issue-900-check2-merge-903-ask.png)
     ![](issue-900-check2-merge-902-merged.png)
   - **Verdict:** Proven
5. It is the same setting as in Settings and on the map: switching in one place changes the others, and the words agree.
   - **Did:** Switched on at the board and opened Settings; saved "Wait for your review" in Settings and looked at the board and the map; switched on at the map and looked at the board and Settings.
   - **Saw:** Settings showed "Merge it at once" or "Wait for your review" to match; the board and the map's Everything proven? step both showed "Auto-merge on" or "Auto-merge off".
     ![](issue-900-check2-map-off.png)
     ![](issue-900-check2-map-on.png)
     ![](issue-900-check2-settings-off.png)
   - **Verdict:** Proven
6. When saving fails, the switch goes back and the problem is said under it.
   - **Did:** Made the save fail and pressed the switch, from on and from off; then pressed again with saving working.
   - **Mocked:** The browser answered the save with an error.
   - **Saw:** The switch stayed as before and "The setting could not be saved." stood in red under the pill; the next press saved and the message went.
     ![](issue-900-check2-failed-from-on.png)
     ![](issue-900-check2-failed-from-off.png)
   - **Verdict:** Proven
7. On screen at computer and phone width in English, Italian and German; in a narrow column the pill goes under the name and its words are never cut.
   - **Did:** Chose each language in Settings and opened the Factory page at 1920, 1440, 1100, 390 and 320, on and off.
   - **Saw:** The words were never cut or outside the column. The pill went under the name where space is short; the longest Italian words wrap to two lines in a narrow column.
     ![](issue-900-check2-it-1440-off.png)
     ![](issue-900-check2-de-1440-on.png)
     ![](issue-900-check2-it-320-off.png)
     ![](issue-900-check2-de-390-on.png)
     ![](issue-900-check2-en-390-off.png)
   - **Verdict:** Proven

<!-- software-factory:check {"promises":[{"promise":"The Factory page always says whether auto-merge is on or off, without opening anything: a pill at the head of Review with the words and the switch, light green when on, white and grey when off.","verdict":"proven","did":"Opened the Factory page, switched the pill off and on, with ten cards in Review and with none.","saw":"\"Auto-merge off\" on a white pill with a grey switch; after one press \"Auto-merge on\" on a light green pill with a green switch.","screenshots":["factory/runs/issue-900-check2-first.png","factory/runs/issue-900-check2-on.png"]},{"promise":"One line under the column's name says what waits there, for on, on with nothing in Review, and off.","verdict":"proven","did":"Switched on and off with ten cards, then emptied Review and switched again.","saw":"On: \"Proven cards merge by themselves. These need you.\" On and empty: \"Proven cards merge by themselves.\" Off: \"Every card waits for your Merge.\"","mocked":"For the empty column only, the page's answer had its Review cards removed in the browser.","screenshots":["factory/runs/issue-900-check2-empty-on.png","factory/runs/issue-900-check2-empty-off.png"]},{"promise":"Merge all and the settings menu are gone.","verdict":"proven","did":"Looked at the head of Review, on and off, and searched the page for a settings button and for Merge all.","saw":"Only the name, the count and the pill; no settings icon and no Merge all.","screenshots":["factory/runs/issue-900-check2-on.png"]},{"promise":"Merge stays in the opened card and works, with everything proven and with something open.","verdict":"proven","did":"Opened #902 (all proven) and pressed Merge; opened #903 (two not seen), pressed Merge, then Merge anyway. First against the real server, then with a stand-in success.","saw":"#902 sent the merge at once; #903 first asked \"Not everything on this card was seen working. Merge it anyway?\" and then sent it with \"anyway\". The real server answered \"#902 has no pull request ready to merge.\"; with the stand-in success both cards said Merged and the button went away.","mocked":"A made-up pull request on the two cards and a made-up success answer to Merge; no real merge into main was made. The merge tests pass.","screenshots":["factory/runs/issue-900-check2-merge-903-ask.png","factory/runs/issue-900-check2-merge-902-merged.png"]},{"promise":"It is the same setting as in Settings and on the map: switching in one place changes the others, and the words agree.","verdict":"proven","did":"Switched on at the board and opened Settings; saved \"Wait for your review\" in Settings and looked at the board and the map; switched on at the map and looked at the board and Settings.","saw":"Settings showed \"Merge it at once\" or \"Wait for your review\" to match; the board and the map's Everything proven? step both showed \"Auto-merge on\" or \"Auto-merge off\".","screenshots":["factory/runs/issue-900-check2-map-off.png","factory/runs/issue-900-check2-map-on.png","factory/runs/issue-900-check2-settings-off.png"]},{"promise":"When saving fails, the switch goes back and the problem is said under it.","verdict":"proven","did":"Made the save fail and pressed the switch, from on and from off; then pressed again with saving working.","saw":"The switch stayed as before and \"The setting could not be saved.\" stood in red under the pill; the next press saved and the message went.","mocked":"The browser answered the save with an error.","screenshots":["factory/runs/issue-900-check2-failed-from-on.png","factory/runs/issue-900-check2-failed-from-off.png"]},{"promise":"On screen at computer and phone width in English, Italian and German; in a narrow column the pill goes under the name and its words are never cut.","verdict":"proven","did":"Chose each language in Settings and opened the Factory page at 1920, 1440, 1100, 390 and 320, on and off.","saw":"The words were never cut or outside the column. The pill went under the name where space is short; the longest Italian words wrap to two lines in a narrow column.","screenshots":["factory/runs/issue-900-check2-it-1440-off.png","factory/runs/issue-900-check2-de-1440-on.png","factory/runs/issue-900-check2-it-320-off.png","factory/runs/issue-900-check2-de-390-on.png","factory/runs/issue-900-check2-en-390-off.png"]}],"try_it":{"open":"/factory","set_up":"Cards wait in Review; switch Auto-merge on and off at the head of the column."}} -->

<!-- prettier-ignore-end -->
