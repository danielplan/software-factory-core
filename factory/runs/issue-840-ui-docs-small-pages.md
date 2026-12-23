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
