# Card #708: Try it shows what is starting instead of an empty tab

Card: https://github.com/danielplan/software-factory-core/issues/708

## Plan (from the card)

1. The tab shows at once a page of Kobble's own: which card, "Starting it" with the current step, updated as the card's view updates.
2. When the start fails, the tab stays and shows the reason (the same words as on the card).
3. When it runs, the tab goes to the address, as today.
4. Do what Daniel did in a real browser, on the demo project and on a product with an API and a page on two ports; screenshots of starting, running, failed.

## Status

All four steps built and checked. Tests (`try-tab.test.ts`, `try-it.test.ts`: 18 pass), type check, lint of the changed folders, format and docs-follow pass. The factory's full verify is its own to run.

## Done

1. **The tab's own page**: `dashboard/src/extensions/factory/try-page.tsx` at `/build/try/<card>` (no sidebar, via `fills`), its logic in `try-tab.ts` (`tryTabOf`, tested). The tab presses Try it itself and follows the copy, so it needs nothing from the card that opened it. `use-try-it.ts` now only opens `/build/try/<number>` at the press (still a press, so the browser allows it); a blocked tab starts the copy from the card and offers Open it again.
2. **Failure stays**: the tab shows "It could not start" and the same text as the card; a refused press shows why; a copy stopped meanwhile is said.
3. **Running**: the tab `location.replace`s to the address (Back does not start it again).
4. **The card hears of changes**: the server's `TryIts` `onChange` marks the label `try-it` (`read-labels.ts`), as the tab starts the copy now.
5. **Found by trying it for real**: the Try it copy had no settings files, so products needing a `.env` never started. `settingsFromExamples` (core, `copies/settings-files.ts`, exported) is now used by `Workspace` and by `try-it/copy.ts`. Test in `try-it.test.ts`.
6. Words in English, Italian and German (`locales/<language>/tryIt.json`); docs: `features/try-it.md`, lesson `trying-a-card-for-real.md`.

## Real browser (what Daniel did)

- Demo project, card in Review: starting, then running (the app opens).
- Product with an API and a page on two ports: it failed on its own (a made-up world with no everyday situation), and the tab said why, in the card's words.
- Phone width and German were looked at as well.

![Starting](issue-708-starting.png)
![Running](issue-708-running.png)
![Failed](issue-708-failed.png)
![Kobble's own, starting](issue-708-kobble-starting.png)
![Kobble's own, running](issue-708-kobble-running.png)
![Phone, German, starting](issue-708-starting-phone-german.png)
![Phone, German, stopped](issue-708-stopped-phone-german.png)

## Learnings

In `docs/reference/lessons/trying-a-card-for-real.md`: a tab that shows its own page depends on nothing else; a copy needs settings files made from the examples.

## Refactor review

Reviewed `try-tab.ts`, `try-page.tsx`, `use-try-it.ts`, the server's `onChange` hook and `settingsFromExamples` against their callers (`Workspace`, `try-it/copy.ts`, the card's `try-it.tsx`).
- The settings-file copy was a duplicate of `Workspace`'s inline loop: already one shared function, no second copy remains.
- `tryTabOf` keeps the tab's decisions out of the screen and is tested; the page is small. No split needed.
- The card's failure text and the tab's differ in layout only (a card line vs. a page box); a shared component would couple two screens for a few lines. Left alone.
- Changed: `press` in `use-try-it.ts` set `opener` and returned in two separate `if (opened)` checks; now one branch. No behaviour change. Type check, lint and format pass.

## Later

Nothing.
