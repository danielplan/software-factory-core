# #840 Kobble's UI docs: one small page per component, with examples

Card: https://github.com/danielplan/software-factory-core/issues/840
(the agreed plan is on the card, agreed by danielplan, 23 December 2026).

## Reach

The docs under `docs/reference/`, every word file of the page in three languages, the words the
server writes for the page, the buttons across the page, and the two places with pulsing dots
(the sidebar's working kobold and the Live tab of a card's panel).

## Done

- `docs/reference/ui/`: a start page, a list of the real screens, and one short page per
  component, foundation and pattern. The four `design-*` pages are gone and every link names the
  new pages. `factory/factory.json` names the start page and `index.css` as the design.
- The doing sign (`core/kobble/doing.ts`) knows the new folder and keeps the old name for other
  products.
- No middle dot in any word Kobble shows; a test reads every word file in every language.
- Every button has an icon before its words, except Cancel and simple yes or no dialogs.
- A small hammer in place of the pulsing dots; it stands still under reduced motion.

## Decisions while building

- Text links written as plain `<button>`, tabs, filters, radios and menu rows are not counted as
  buttons and got no icon. The yes and no answers asked inside a row (Signals, house rules) are
  not dialogs and got icons.
- A split card is now titled "…, part 2: …".
- Words only an agent reads keep their dots.
- A new page, `features/sidebar.md`, holds what the old pages said about the sidebar.

## What moved from the four old pages

| What                                                        | Where it is now                              |
| ----------------------------------------------------------- | -------------------------------------------- |
| Text colour order, contrast, light only                     | `ui/foundations/colours.md`                  |
| What may move, nothing loops without reason, rows in and out | `ui/foundations/movement.md`                |
| Icons on buttons, link buttons                              | `ui/components/button.md`                    |
| The face, the team panel                                    | `ui/components/face.md`                      |
| Soft red problem against amber warning                      | `ui/components/problem-box.md`               |
| Busy buttons                                                | `ui/patterns/waiting.md`                     |
| Folding lists                                               | `ui/patterns/list.md`                        |
| Greyed out with the reason                                  | `ui/patterns/page.md`                        |
| Tabs on a phone                                             | `ui/components/tabs.md`                      |
| Sidebar                                                     | `features/sidebar.md`                        |
| Grey tile for Backlog and no persona                        | `features/sieve-rows.md`                     |
| A card's messages, the waiting box                          | `features/factory-cards.md`                  |
| Pull request button colours                                 | `features/merging.md`                        |
| Source and type colours                                     | `features/signals.md`                        |
| One colour per kind of stuck card                           | `features/stuck-cards.md`                    |
| Stylesheet and font                                         | `features/theme.md`                          |

## What was dropped, and why

- Type sizes, corners, spacing, shadows, colour values, the table of state colours, frame widths
  and paddings: they are in `index.css` and the code, and the plan says not to copy them.
- The list of the kobolds' hats and of persona colours: in the code; `face.md` says the rest.
- Buttons shrinking while pressed, and a green check on a ready row: not found in the code, and
  the code counts.
- "One weight for status words, the picked filter bolder", setup sitting in the same frame, the
  Releases' suggested number: already said by a feature page or the field's example.
- The wordmark's font and the stack's movement: already in `features/theme.md` and
  `features/sieve.md`.

## Checks

- Dashboard tests and `core/test/doing.test.ts`: 440 of 440 pass. The server and core tests near
  the changed words pass.
- Type check and `check:docs`, `check:docs-follow` and the copy-paste check pass.
- Lint: one finding left, in `explorations/expert-asks.ts`, a file this branch does not touch.
- On screen, on the copy's demo. A working kobold, the Live tab and sorted signals were made by
  changing the served data in the browser only.

![Sidebar with a working and resting kobolds](issue-840-sidebar.png)
![Sidebar on a phone](issue-840-sidebar-phone.png)
![Live tab](issue-840-live-tab.png)
![Live tab on a phone](issue-840-live-tab-phone.png)
![A signal from the backlog](issue-840-signals.png)
![A signal from the backlog on a phone](issue-840-signals-phone.png)
![No such page](issue-840-no-page.png)
![No such page on a phone](issue-840-no-page-phone.png)
![Board gallery](issue-840-board-gallery.png)

## Refactor review

Read the diff against the card and searched for other mentions of the old dots: a line in
`docs/reference/kobolds.md` and a comment in `card-panel.tsx` still spoke of them and are put
right. The hammer is one shared component. The plan line got its change form as a component of its
own.

A second pass: ten code comments that still quoted the old dotted wording now say what the page
shows. The button's own spinner and the icons beside it were read in the code: a busy button shows
both, as the waiting page says. No other change.

## Noticed

- Other pulsing or breathing dots remain outside the two places the card names: the explorer
  header, the try-out hint, the chat's thinking dots, a building card and the build line.
- `npm run lint` finds the line in `expert-asks.ts` above, and `knip` lists `vite` in
  `server/src/app/dev-page.ts`.
- Saved persona files and setup cards may still hold a middle dot in their own data.

## Result

Checked in the running copy, with the real AI (Sieve sorting signals, the builder on a small demo card
#908 that was made for this). The server's stand-ins made up the demo board and its Review cards.

### What was built

The UI docs as one small page per component and pattern in `docs/reference/ui/`; no middle dot in
Kobble's words in three languages; an icon on buttons; a small hammer in place of the pulsing dots on
a working kobold and on the Live tab.

### How to try it

Open Signals and press **Go through them**: Sieve gets the hammer in the sidebar. Switch Bolt on with a
card in To do and open the card: the Live tab has the hammer. Open any address that is no page.

### Fixed while checking

- On the sidebar's page rows the hammer covered the small face completely. It now sits above and
  beside it.
- The **Submit** button of a choice on an exploration's board had no icon. It has the send icon.
- The demo's three personas still showed a middle dot on the Personas page. They use a comma.
- `docs/reference/kobolds.md` still quoted the faces' words with a middle dot.

### Proof

Not proven: promise 6.

1. **Promise:** Kobble's UI docs are one small page per component or pattern, with a start page and a list of screens to start from, in place of the four `design-*` pages.
   - **Did:** Read every page under `docs/reference/ui/`, compared the old pages from main with them, followed the run file's list of moves, checked every file the pages name and ran the docs check.
   - **Saw:** 24 pages (start, screens, 13 components, 3 foundations, 6 patterns). Every component, foundation and pattern page opens with good beside not and names no source. All named files exist, the four old pages are gone, the docs check passes. `factory/factory.json` names the new start page and `index.css`.
   - **Verdict:** Proven: these are repository pages, so the pages and the docs check are the proof.
2. **Promise:** No middle dot in any word Kobble shows, in English, Italian and German.
   - **Did:** Set each language in Settings and read the text, hover titles and screen-reader labels of 22 pages in each.
   - **Saw:** The only dots were the three demo personas' own place lines, now fixed. A signal from the backlog reads "Backlog #49" with its parts set apart by space.
     ![A signal from the backlog](issue-840-check-signal-backlog.png)
     ![The same on a phone](issue-840-check-signal-backlog-phone.png)
     ![Factory in Italian](issue-840-check-factory-italian.png)
   - **Verdict:** Proven: nothing Kobble writes on those pages holds a middle dot.
3. **Promise:** The word test fails on a middle dot in any language.
   - **Did:** Put a dot into one German word, ran the test, put the word back.
   - **Saw:** It failed and named `de shell.kobold.quiet`; without the dot it passes.
   - **Verdict:** Proven: seen failing and passing.
4. **Promise:** No pulsing dots: a working kobold in the sidebar and the Live tab show the small hammer, and the breathing face stays.
   - **Did:** Started Sieve and then Bolt for real and watched the sidebar and card #908's Live tab, at computer and phone width.
   - **Saw:** The hammer beside the working face in the row of faces and on the page's row, resting kobolds without it, and the hammer on the Live tab. The face keeps its breathing.
     ![Before the fix: the hammer hides Sieve's face on the Signals row](issue-840-check-row-before.png)
     ![Sieve working, after the fix](issue-840-check-working.png)
     ![Bolt working](issue-840-check-bolt-working.png)
     ![Sidebar on a phone](issue-840-check-sidebar-phone.png)
     ![Live tab](issue-840-check-live-tab.png)
     ![Live tab on a phone](issue-840-check-live-tab-phone.png)
   - **Verdict:** Proven: seen with real work at both widths.
5. **Promise:** Under reduced motion the hammer stands still.
   - **Did:** Turned reduced motion on with a kobold working and read the hammers' movement twice, 600 ms apart.
   - **Saw:** No animation and no change of place with reduced motion; bobbing without it.
   - **Verdict:** Proven: still when calm is asked for.
6. **Promise:** Every button has an icon before its words, except Cancel and the buttons of a simple yes or no dialog.
   - **Did:** Went through the pages, a Review card, the add dialog and the exploration boards in the three languages.
   - **Saw:** After the Submit fix, every button met there has its icon. Filters, choices and text links have none, as before. Buttons that only show in rare moments were not on screen.
     ![A Review card's buttons](issue-840-check-review-card.png)
     ![The board gallery](issue-840-check-board-gallery.png)
   - **Verdict:** Not proven: the buttons of rare moments were not seen (preparing or making a release, the Expert's points and house rules, the reload notice, starting a stopped project).
   - **Look at:** The buttons that only show now and then, such as Prepare and Release on the Releases page.
   - **Try it:** Open the Releases page of a project connected to GitHub with something to release.
   - **Should see:** A small icon before the words of the button.
7. **Promise:** "Go to Home" on the no-page screen has an icon.
   - **Did:** Opened an address that is no page, at both widths, and pressed the button.
   - **Saw:** A house before the words; it goes to Home.
     ![No page](issue-840-check-no-page.png)
     ![No page on a phone](issue-840-check-no-page-phone.png)
   - **Verdict:** Proven.

### Journeys

1. **Sorting new signals.** Signals, Go through them: Sieve reads with the hammer in the sidebar, the
   signals come out in groups, a backlog one opens with "Backlog #49".
2. **Building a card.** Demo card #908 to To do, Bolt on, open the card: the Live tab follows the steps.
   The demo's build then stopped on a problem of the demo project (see Later). Bolt was switched off again.
3. **A wrong address.** No-page screen, Go to Home.
4. **Three languages.** Each set in Settings, then back to "As the browser".

The board gallery was looked at in the copy only, not side by side with main.

### Later

- Other pulsing or breathing dots remain outside the two places the card names, for one "Sieve is trying
  it out" on a signal.
- The demo's build of #908 committed `shop/node_modules` (about 28,000 files) and stopped on its own
  check.
- Saved persona files and setup cards of a team's own project may still hold a middle dot.

### Feature check limited

Buttons of rare moments were not brought on screen.

- Releases: open a connected project's Releases page with something to release and look at Prepare and
  Release.

### Try it

- **Open:** /signals

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** A few buttons that only show now and then, such as for making a release, were not seen on
  screen. If one has no icon, only its look is off. Glance at them the next time you use them.
