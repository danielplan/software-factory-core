# #900 Review always shows whether auto-merge is on, and Merge all goes

Card: https://github.com/danielplan/software-factory-core/issues/900

## The agreed plan

A pill at the head of Review, "Auto-merge on" or "Auto-merge off" with the switch, in place of the
settings menu; one line under the column's name; Merge all, its route and words go; Merge on one card
stays. The same setting as in Settings and on the map (`merge-switch.ts`).

## Plan and checks

- Which line stands under the name (on, on with nothing, off): unit test in `merge-switch.test.ts`.
- The pill, the line, a failed save, three languages, computer and phone width: in the browser.

## Reach

- `auto-merge.tsx` is shown at the head of Review and on the decision step of How it builds.
- `POST /api/kobble/factory/merge-all` was called only by `merge-all.tsx`; Sprocket's buttons and the
  try-it routes use `.../merge`.
- Docs: features/merging.md, features/factory-cards.md, ui/patterns/page.md.

## Done

- `auto-merge.tsx` is the pill, with `MergeLine` under Review's name; `review-settings.tsx`,
  `merge-all.tsx`, the merge-all route and their words are gone.
- Found on the way: Settings showed "Merge it at once" while the setting was off, because the empty
  value was read as nothing set (`choice-shown.ts`, with a test).
- "Merge by itself" in the map's step text and the card's note now says "Auto-merge".
- A long pill (Italian, narrow column) wraps to two lines instead of spilling out.

## Checked in the browser (demo board)

On and off with ten cards and with none (the empty board by changing the page's answer); Settings,
map and Review agree both ways; a save that fails (made up by the browser); English, Italian,
German at 390, 1440 and 1920; Italian from 320 to 1366.

![Auto-merge off](issue-900-off-en.png)
![Auto-merge on](issue-900-on-en.png)
![Nothing in Review](issue-900-on-empty.png)
![A save that failed](issue-900-save-failed.png)
![The switch on the map](issue-900-map-en.png)
![Italian at 1280](issue-900-laptop-it.png)
![Italian at phone width](issue-900-phone-it.png)
![German at phone width](issue-900-phone-de.png)

## Not proven

- Merge on one card in the browser: no card on the demo board has a pull request, so none offers it.
  Its code is unchanged and its server tests pass.

## Refactor

Reviewed the diff against the plan and the callers of what changed.

- Fixed: the pill and the line each opened a stream of their own (`useFactoryState`), two more that
  stayed open with the page; a browser keeps about six to one server. They read the state with
  `useStateRead` (`api/live.ts`), and the page's stream keeps it up to date.
- Fixed: only Review's head wraps; Building's stays as it was.
- Comments say "Auto-merge" as the screens do.
- A column's head is its own component (`ColumnHead`): `Column` had grown past the lint's limit.
- Checked after: type check, lint, unused code, borders, the page's build, the page's tests and the
  merge tests (494 passed).
- Not looked at again in a browser: no product runs in this step.

## Later

- Seen while checking, all there before this card: Home's "Open" links use `?card=` but the Factory
  page reads `?open=`; at phone width in German the Stuck box scrolls the page sideways; in Italian
  at laptop width "Come costruisce" is cut off at the head of Building.
- `builder-pill.tsx` and `setup-keys.tsx` also open a stream each through `useFactoryState`;
  `useStateRead` would do.

## Learnings

Written to the lessons: `useStateRead` over a second stream (building-the-page), a setting saved as
empty (empty-settings), trying Merge on the demo board. No design rule: the card brought no correction.

## Feature check

### Journeys

1. **Look at Review and switch.** Opened the Factory page: the pill and its line were there off and
   on, with ten cards and with none (the empty column by changing the page's answer). No settings
   menu, no Merge all. No console errors.
   ![off](issue-900-check-off.png) ![on](issue-900-check-on.png) ![empty](issue-900-check-empty-on.png)
2. **One setting, three places.** Off in Settings showed off on the board and on the map; on at the
   map showed on on the board and in Settings; off on the board showed in Settings.
   ![map](issue-900-check-map-off.png) ![settings](issue-900-check-settings-off.png)
3. **A save that fails** (the browser answered 500), from off and from on: the switch stayed, the
   problem stood under it, the next press saved.
   ![failed](issue-900-check-save-failed-on.png)
4. **Merge on one card.** A made-up pull request added to the panel's answer. Proven (#902): Merge
   called the server at once. Open (#903): it asked first, then called with "anyway". The server
   said there is no pull request, so a merge into main was not seen. Auto mode blocks `git push`,
   so no branch was put in the demo's code. The merge tests pass (merge-step, merge-button).
   ![asks](issue-900-check-merge-903-ask.png) ![answer](issue-900-check-merge-902-said.png)
5. **Languages and widths** (en, de, it at 1440, 1100, 390, 320): the pill's words were never cut;
   it goes under the name where the column is narrow. The sideways scroll in German at phone width
   stays with Review's head hidden (the Stuck box).
   ![it](issue-900-check-it-off-1440.png) ![de](issue-900-check-de-on-390.png)

### Second round (the first had no Proof)

Walked again in the running page, on the demo board; nothing needed fixing.

1. **Switch and look.** Off, then on; with ten cards and with none (the column emptied in the
   browser's copy of the page's answer). No settings menu, no Merge all.
   ![off](issue-900-check2-first.png) ![on](issue-900-check2-on.png) ![empty](issue-900-check2-empty-on.png)
2. **One setting, three places.** On at the board showed in Settings; off saved in Settings showed
   on the board and the map; on at the map showed on the board and in Settings.
   ![map](issue-900-check2-map-on.png) ![settings](issue-900-check2-settings-off.png)
3. **A save that fails** (answered 500 by the browser), from on and from off: the switch stayed,
   the problem stood under it, the next press saved. ![failed](issue-900-check2-failed-from-off.png)
4. **Merge on one card**, with a stand-in pull request on #902 and #903: the real server was asked
   and refused (no pull request); with a stand-in success the card said Merged. #903 asked first
   and sent "anyway". Merge tests pass. ![ask](issue-900-check2-merge-903-ask.png) ![merged](issue-900-check2-merge-902-merged.png)
5. **en, de, it at 1920, 1440, 1100, 390, 320**, on and off: the pill never cut or outside its
   column. ![de](issue-900-check2-de-1440-on.png) ![it](issue-900-check2-it-320-off.png)

Console errors: only the made-up 500s and the refused merges.
