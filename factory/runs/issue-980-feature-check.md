# Feature check of card #980

<!-- prettier-ignore-start -->

A working kobold in the sidebar is now in full colour with a small still green dot at the top right of its face, both in the row of faces and on its page's row. A resting one is paler with no dot, and nothing moves. The card panel's Live tab has the same dot before the word, and the bobbing hammer sign is gone. The UI docs, sidebar and kobolds pages say the new rule.

Checked with real work in the demo project: Bolt built two small README cards made for this (#913, now in Review, and #914), while Doodle answered a message in exploration X-1. The builder is switched off again. No console errors.

## Proof

It works as intended: all 8 promises proven.

1. A working kobold in the row of faces is in full colour with a small still green dot at its top right.
   - **Did:** Switched the builder on so Bolt really built a card, then sent Doodle a message in X-1.
   - **Saw:** Bolt and Doodle were in full colour with a 7px dot in the success green (rgb 18,165,148) and a ring in the sidebar's colour. The line said "2 at work", or "1 at work" with Bolt alone.
     ![](issue-980-check-two-working.png)
     ![](issue-980-check-sidebar-two.png)
   - **Verdict:** Proven
2. A working kobold on its page's row has the same dot.
   - **Did:** Watched the Explorations and Factory rows while Doodle and Bolt worked.
   - **Saw:** Both rows showed the face in full colour with the dot at the top right. Signals and Testing, resting, had none.
     ![](issue-980-check-sidebar-two.png)
   - **Verdict:** Proven
3. A resting kobold is paler and has no dot.
   - **Did:** Looked at the sidebar once the first build had ended, on computer width and in the phone menu.
   - **Saw:** "All resting": every face paler, no dot on any face or page row.
     ![](issue-980-check-resting.png)
     ![](issue-980-check-phone-menu.png)
   - **Verdict:** Proven
4. Nothing in the sidebar moves while a kobold works.
   - **Did:** With two kobolds at work, took a picture of the sidebar every half second for about 4 seconds and listed the running animations.
   - **Saw:** All pictures were the same, and no animation was running in the sidebar.
     ![](issue-980-check-sidebar-two.png)
   - **Verdict:** Proven
5. The Live tab shows a small still dot instead of the hammer, only while an agent works on the card.
   - **Did:** Opened #913 while Bolt built it and #914 on a phone width, then #913 again after it had finished.
   - **Saw:** "Live" had the green dot before it and no hammer. The finished card had only Card and Activity.
     ![](issue-980-check-live-tab.png)
     ![](issue-980-check-phone-live.png)
     ![](issue-980-check-no-live.png)
   - **Verdict:** Proven
6. What a kobold does is still said on hover, on focus and to a screen reader, and the line still counts who is at work.
   - **Did:** Hovered Bolt's face, focused Doodle's, and read the page's accessibility tree.
   - **Saw:** Tooltips "Bolt: Building #913" and "Doodle: Exploring an idea". The rows read "Bolt is working: Building #913 Add a closing line to the README", resting faces "…: Resting", and the line "2 at work".
     ![](issue-980-check-hover.png)
     ![](issue-980-check-focus.png)
   - **Verdict:** Proven
7. The sidebar works the same at phone width, with a kobold at work and with all resting.
   - **Did:** Opened the menu at 390px with all resting, and again while Bolt built #914.
   - **Saw:** All resting had no dots. With Bolt at work, its face and the Factory row had the dot and the line said "1 at work".
     ![](issue-980-check-phone-menu.png)
     ![](issue-980-check-phone-menu-working.png)
   - **Verdict:** Proven
8. Bolt's hammer on the building card, the hammer in a card's status chip and the kobolds in "Your kobolds" are unchanged.
   - **Did:** Looked at the building card and its panel during the build, then opened "Your kobolds" from Bolt's face.
   - **Saw:** Bolt still had the hammer on the card, the chip "Refactor 1 min" kept its hammer icon, and the team panel showed the kobolds as before.
     ![](issue-980-check-live-tab.png)
     ![](issue-980-check-team.png)
   - **Verdict:** Proven

<!-- software-factory:check {"promises":[{"promise":"A working kobold in the row of faces is in full colour with a small still green dot at its top right.","verdict":"proven","did":"Switched the builder on so Bolt really built a card, then sent Doodle a message in X-1.","saw":"Bolt and Doodle were in full colour with a 7px dot in the success green (rgb 18,165,148) and a ring in the sidebar's colour. The line said \"2 at work\", or \"1 at work\" with Bolt alone.","screenshots":["factory/runs/issue-980-check-two-working.png","factory/runs/issue-980-check-sidebar-two.png"]},{"promise":"A working kobold on its page's row has the same dot.","verdict":"proven","did":"Watched the Explorations and Factory rows while Doodle and Bolt worked.","saw":"Both rows showed the face in full colour with the dot at the top right. Signals and Testing, resting, had none.","screenshots":["factory/runs/issue-980-check-sidebar-two.png"]},{"promise":"A resting kobold is paler and has no dot.","verdict":"proven","did":"Looked at the sidebar once the first build had ended, on computer width and in the phone menu.","saw":"\"All resting\": every face paler, no dot on any face or page row.","screenshots":["factory/runs/issue-980-check-resting.png","factory/runs/issue-980-check-phone-menu.png"]},{"promise":"Nothing in the sidebar moves while a kobold works.","verdict":"proven","did":"With two kobolds at work, took a picture of the sidebar every half second for about 4 seconds and listed the running animations.","saw":"All pictures were the same, and no animation was running in the sidebar.","screenshots":["factory/runs/issue-980-check-sidebar-two.png"]},{"promise":"The Live tab shows a small still dot instead of the hammer, only while an agent works on the card.","verdict":"proven","did":"Opened #913 while Bolt built it and #914 on a phone width, then #913 again after it had finished.","saw":"\"Live\" had the green dot before it and no hammer. The finished card had only Card and Activity.","screenshots":["factory/runs/issue-980-check-live-tab.png","factory/runs/issue-980-check-phone-live.png","factory/runs/issue-980-check-no-live.png"]},{"promise":"What a kobold does is still said on hover, on focus and to a screen reader, and the line still counts who is at work.","verdict":"proven","did":"Hovered Bolt's face, focused Doodle's, and read the page's accessibility tree.","saw":"Tooltips \"Bolt: Building #913\" and \"Doodle: Exploring an idea\". The rows read \"Bolt is working: Building #913 Add a closing line to the README\", resting faces \"…: Resting\", and the line \"2 at work\".","screenshots":["factory/runs/issue-980-check-hover.png","factory/runs/issue-980-check-focus.png"]},{"promise":"The sidebar works the same at phone width, with a kobold at work and with all resting.","verdict":"proven","did":"Opened the menu at 390px with all resting, and again while Bolt built #914.","saw":"All resting had no dots. With Bolt at work, its face and the Factory row had the dot and the line said \"1 at work\".","screenshots":["factory/runs/issue-980-check-phone-menu.png","factory/runs/issue-980-check-phone-menu-working.png"]},{"promise":"Bolt's hammer on the building card, the hammer in a card's status chip and the kobolds in \"Your kobolds\" are unchanged.","verdict":"proven","did":"Looked at the building card and its panel during the build, then opened \"Your kobolds\" from Bolt's face.","saw":"Bolt still had the hammer on the card, the chip \"Refactor 1 min\" kept its hammer icon, and the team panel showed the kobolds as before.","screenshots":["factory/runs/issue-980-check-live-tab.png","factory/runs/issue-980-check-team.png"]}],"try_it":{"open":"/factory"}} -->

<!-- prettier-ignore-end -->
