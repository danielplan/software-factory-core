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

In `docs/reference/lessons/trying-a-card-for-real.md`: a tab that shows its own page depends on nothing else; a copy needs settings files made from the examples. After the feature check: the demo needs a local branch for a card to try; a program left from an earlier try can hold a port (uncertain whether Stop leaves such programs).

## Refactor review

Reviewed `try-tab.ts`, `try-page.tsx`, `use-try-it.ts`, the server's `onChange` hook and `settingsFromExamples` against their callers (`Workspace`, `try-it/copy.ts`, the card's `try-it.tsx`).
- The settings-file copy was a duplicate of `Workspace`'s inline loop: already one shared function, no second copy remains.
- `tryTabOf` keeps the tab's decisions out of the screen and is tested; the page is small. No split needed.
- The card's failure text and the tab's differ in layout only (a card line vs. a page box); a shared component would couple two screens for a few lines. Left alone.
- Changed: `press` in `use-try-it.ts` set `opener` and returned in two separate `if (opened)` checks; now one branch. No behaviour change. Type check, lint and format pass.

## Later

Nothing.

## Result (feature check)

### What was built

Pressing Try it opens a tab on a page of Kobble's own (`/build/try/<card>`): the card's number and title, "Starting it" and the step the copy is on. When the start fails the tab stays and shows the reason; when it runs the tab goes to the app's address.

### Proof

It works as intended: all 4 promises proven.

1. **Promise:** Pressing Try it opens a tab that at once says which card and what is being started ("Starting it" and the current step), never an empty `about:blank`.
   - **Did:** On the Factory page of the copy (demo project "Acme"), opened card #44 in Review, pressed Try it with a local branch `factory/issue-44` made in the demo project (not pushed: the factory takes this computer's branch when the host has none). Followed the new tab. Did it again for card #45, sampling the tab's text every 250 ms with a script. Also with the browser at 390 px wide and the language set to German.
   - **Mocked:** the demo project has no pull-request branches for its made-up cards, so I made two local branches in the demo project (`factory/issue-44`, `factory/issue-45`, taken from its `main`) and removed them afterwards. The page and its API (the demo's `shop` and `orders`) are the real ones.
   - **Saw:** #44: "#44 Show the delivery day in the basket / Starting it / Starting the app with the demo's data… / This can take a few minutes. The app opens here by itself." #45: first sample (88 ms) is the blank React start, at 341 ms "Starting it / Getting its packages ready…". The card's own Try it box showed the same step at the same time. German: "Wird gestartet / Die Version der Karte wird geholt…". Phone width: centred and readable.
     ![Starting](factory/runs/issue-708-check-starting-step.png)
     ![The card beside it](factory/runs/issue-708-check-card-starting.png)
   - **Verdict:** Proven: the tab says which card and what is starting, with its step, from the first moment after the page loads. (The copy of this demo starts in a few seconds, so I saw the "demo's data" and the "packages" steps, not every step in one run.)
2. **Promise:** When the start fails the tab stays and shows the reason, in the same words as on the card.
   - **Did:** (a) Pressed Try it on #44 before it had a branch. (b) Pressed it on #45 while a leftover orders program (from an earlier try of #44, before this check) held the orders port. Read the card's Try it box for the same text. Looked at it at 390 px wide and in German.
   - **Saw:** (a) tab: "It could not start: The card's version (the branch factory/issue-44) is not there to try: it was not pushed yet." and "Press Try it on the card to try again."; the card showed the identical sentence. (b) tab: "The factory could not start the copy's products to check the feature (Shop did not answer)…" with a line each for Orders service and Shop; the server's answer holds the same text. The tab did not close, and a reload tried again and showed the reason again. Phone: the long folder path wraps, nothing cut. German: the heading and the hint are German ("Sie ließ sich nicht starten", "Drücke auf die Karte „Ausprobieren“…"), the reason is the server's English text, as on the card.
     ![Failed, no branch](factory/runs/issue-708-check-starting.png)
     ![Failed, port held](factory/runs/issue-708-check-failed.png)
     ![Failed, phone](factory/runs/issue-708-check-failed-phone.png)
     ![Failed, phone, German](factory/runs/issue-708-check-failed-phone-german.png)
   - **Verdict:** Proven: the tab stays and says why, in the card's words.
3. **Promise:** When the copy runs, the tab goes to its address, as today.
   - **Did:** Pressed Try it on #44 (copy starts): the tab changed by itself. Pressed it again on the running copy: the tab went there within about 0.3 s. Used Back in that tab. Used "Open it again" on the card. With the browser's tab blocked (`window.open` made to return nothing), pressed Try it on the card.
   - **Saw:** the tab ended at http://127.0.0.1:20298/ (the demo's page, "New web app"). Back did not return to the starting page (no history entry of it). "Open it again" opened the same address. With the tab blocked, the card started the copy itself and said "Your browser stopped the new tab. Use "Open it again"."; "Open it again" then opened the app. The card showed "The card's version is running (79e6c0a)", Open it again, Stop trying.
     ![The app in the tab](factory/runs/issue-708-check-running.png)
     ![The card running](factory/runs/issue-708-check-card-running.png)
     ![Tab blocked](factory/runs/issue-708-check-blocked.png)
   - **Verdict:** Proven: the tab ends on the app.
4. **Promise:** Pressing Try it on a card in Review of the demo project, with an API and a page on two ports, works in a real browser and shows starting, running and failed.
   - **Did:** The demo project is a product with a page (`shop`) and an API (`orders`) on two ports. Did promises 1 to 3 there, with the card's button in a real browser.
   - **Saw:** starting, running and failed all seen (the pictures above). A second product (Kobble's own) was not tried: the builder's pictures of it are in the run file, I did not repeat them.
   - **Verdict:** Proven for the product with an API and a page on two ports.

### Journeys

1. **A person wants to try a card that has no pushed branch.** Pressed Try it on #44 and #900. Tab said it could not start and why; the card said the same. No console errors in the tab. ![](factory/runs/issue-708-check-starting.png)
2. **A person wants to try a card and see the app.** #44: Try it, tab says Starting it, then the app. Console: two 404 for `/api/items` from the demo's starter page (the demo's own content, not the card). ![](factory/runs/issue-708-check-running.png)
3. **A person reloads the tab while it failed.** Reload on #45's tab pressed Try it again by itself and showed the reason again (the port was still held). No new errors.
4. **A person presses Try it again on a running copy, then goes Back.** The tab joined the copy and went to it; Back stayed on the app.
5. **A person whose browser blocks the new tab.** The card started the copy, said so, and "Open it again" worked. ![](factory/runs/issue-708-check-blocked.png)
6. **In reach, not in the card: the card of a card with steps (#900) and the board.** Looked at card #900 (steps, Works/Doesn't work, "Not seen working") and the Factory board: unchanged. ![](factory/runs/issue-708-check-card-900.png)

Not tried: the tab after the copy is stopped while it was still starting ("It is not running any more…"): this demo starts too fast to stop it midway; its tests pass (`try-tab.test.ts`) and the builder's picture is in the run file. The language was set to German for one look and set back to "As the browser".

### Try it

- **Open:** /build
- **Set up:** none

### Later

- A program of an earlier try of #44 (`pretend-orders.mjs`, started before this check, not by it) stayed running after its copy was taken away and kept holding the orders port, so a second card's Try it failed with a clear reason. Whether Stop leaves orphans is worth a card of its own.
