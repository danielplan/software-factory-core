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

- `builder-pill.tsx` and `setup-keys.tsx` also open a stream each through `useFactoryState`;
  `useStateRead` would do.

