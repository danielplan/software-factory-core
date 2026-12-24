# Folders go when their card or exploration is done, never with work still needed

Card: https://github.com/danielplan/software-factory-core/issues/873 (agreed
plan on the card, 2026-12-23).

## Plan and checks

1. One function takes a card's folder with what is beside it and the check of
   main: `builder/card-folders.ts`, used by `card-copies.ts`.
2. Merged or closed cards lose everything (prototype folder too), after saving:
   `builder/finished-cards.ts`; `-data` stays while the card is open.
3. Stuck cards keep their folder; idle folders are emptied of packages and
   build output.
4. Hub: the same for closed projects (`builder/closed-project.ts`).
5. Explorations: push before a copy goes; unused copies only with commits on
   the code host.
6. Decision 0114 and the pages.

Checks: `card-folders.test.ts`, `prototype-copies.test.ts`,
`copy-upkeep.test.ts`, `prototype-changes-kept.test.ts`,
`tidy-projects.test.ts`, all with real git.

## Reach

Board reading (`board-work.ts` calls `settle`), the hub's tidying, Drop and
Hand off of an exploration, the prototypes' upkeep, saved work. No screen
changes: what is kept is said in the server's log, as before.

## Later

- An older Kobble's `build-demo…` folders beside `build` still stay.
- The sweep of merged copies does not check for unpushed commits; the branch
  stays on the computer.
- `docs/decisions/index.md` clashed with main (every decision adds a row): a
  candidate to split. The card's decision moved from 0110 to 0113, then to 0114 (main took 0113).
- `docs/reference/features/index.md` is at its word limit, so
  `folder-cleanup.md` is linked from `build-copies.md` only.

## After bringing main in (2026-12-24)

Type check, lint, unused code, copy-paste, server module borders, format,
docs-follow, the size and docs checks, and the test files near the change
pass. The full verify is the factory's.

## Refactor (2026-12-24)

Reviewed the diff and its callers (board reading, hub tidying, Drop and Hand
off, upkeep). The card folder's name (`cardCopyName`, now in
`card-folders.ts`) and "does the project have an origin" (`hasOrigin` in
`copy-changes.ts`) are each written once. No behaviour changed; type check,
lint, unused code, copy-paste, module borders and 66 tests nearby pass.

Later: a finished card whose folder has to stay is tried again, with a fetch,
at every board reading.

## Result

A card's or exploration's folders go when it is done, with what was made beside them; work not on the code host is saved there first. No screen changes.

### Proof

Not proven: promises 9, 10, 11, 12, 13, 14 and 15.

1. **Promise:** In tests with real git: a stuck card's folder with uncommitted work is still there after 30 days and with a nearly full disk; only its packages and build output went.
   - **Did:** Ran `card-folders.test.ts`. The nearly-full-disk half was missing, so I added it: the builder's make-room step runs with 0 bytes free.
   - **Saw:** 6 of 6 pass; the unfinished file is still there, `node_modules` and `dist` are gone.
   - **Verdict:** Proven: by the card's own measure, a real-git test.
2. **Promise:** In tests: a merged card leaves nothing named after it and no check of main; card 70 is untouched when card 7 goes.
   - **Did:** Ran `card-folders.test.ts`.
   - **Saw:** The merged-card test passes; what was unfinished is on the code host first.
   - **Verdict:** Proven: real-git test.
3. **Promise:** In tests: when the push fails, the folder stays with all its work, and the reason is said once.
   - **Did:** Ran `card-folders.test.ts` (push address made unreachable).
   - **Saw:** Folder, work and data stay; one line about card 7 after two readings.
   - **Verdict:** Proven: real-git test.
4. **Promise:** In tests: a card in Review keeps its `-data`, and loses it when merged.
   - **Did:** Ran `card-folders.test.ts`.
   - **Saw:** Passes.
   - **Verdict:** Proven: real-git test.
5. **Promise:** In tests: a dropped exploration with uncommitted changes has them on the code host before its copy goes.
   - **Did:** Ran `prototype-copies.test.ts` and `prototype-changes-kept.test.ts`; also dropped one in the running product (promise 8).
   - **Saw:** Both pass.
   - **Verdict:** Proven: real-git test, and seen live.
6. **Promise:** In tests: a prototype with a commit that was not pushed stays.
   - **Did:** Ran `copy-upkeep.test.ts`.
   - **Saw:** Passes.
   - **Verdict:** Proven: real-git test.
7. **Promise:** In tests: with the board not readable, nothing is deleted.
   - **Did:** Ran `tidy-projects.test.ts` and `card-folders.test.ts`.
   - **Saw:** Nothing goes without the board saying the card is finished.
   - **Verdict:** Proven: real-git test.
8. **Promise:** A dropped exploration's unfinished work is saved on the code host, then its copies go with what is beside them.
   - **Did:** Opened X-1 in the page, which made the copies of versions A and B; added an unfinished file to A; pressed **Drop**.
   - **Saw:** The demo's code host has `proto/X-1-a` with "Kept before the copy of proto/X-1-a was taken away", holding the file and no installed packages. Both copies, their marks and logs are gone.
     ![X-1 open](factory/runs/issue-873-x1-open.png)
     ![After Drop](factory/runs/issue-873-dropped.png)
   - **Verdict:** Proven: seen in the running product.
9. **Promise:** A merged card's folder goes with everything beside it (demos, data, ports, check of main), after saving what is not on the code host.
   - **Did:** Made card #44's prototype copy with `software-factory prototype 44`, added an unfinished file, moved #44 to Done and restarted the server.
   - **Saw:** That prototype copy went and its file is on the code host as `refs/kobble/saved/issue-44`. A builder's `card-<n>` folder with demos, data and a check of main was not made on the running factory.
     ![#44 in Done](factory/runs/issue-873-card-44-done.png)
   - **Verdict:** Not proven: only the prototype's folder was seen go; the builder's folder is shown by tests.
   - **Look at:** The folders beside the project after a merge
   - **Try it:** Merge a card the builder built, then open the folder that holds the builder's copies.
   - **Should see:** Nothing named after that card.
10. **Promise:** A card in progress, paused or stuck keeps its folder; after a day unused only installed packages and build output go.
   - **Did:** Not tried live (see below); ran the tests.
   - **Saw:** The tests pass.
   - **Verdict:** Not proven: no stuck card's folder could be made and aged on the running factory.
   - **Look at:** A stuck card's folder a day later
   - **Try it:** Leave a stuck card for more than a day, then open its folder.
   - **Should see:** The code and unfinished files are there; `node_modules` is gone.
11. **Promise:** A card back in To do or in Review loses its folder only once all its work is on the code host; its data stays until merged or closed.
   - **Did:** Not tried live; ran the tests.
   - **Saw:** The tests pass.
   - **Verdict:** Not proven: no builder's folder was made on the running factory.
   - **Look at:** A card in Review on your computer
   - **Try it:** Open the folder that holds the builder's copies while a card waits in Review.
   - **Should see:** No folder for the card, but its `-data` folder if it had one.
12. **Promise:** A card closed without merging has its unsaved work saved on the code host, then its folder goes.
   - **Did:** Not tried live; the code is the same path as a merged card, covered by tests.
   - **Saw:** The tests pass.
   - **Verdict:** Not proven: not seen on the running factory.
   - **Look at:** A card you close without merging
   - **Try it:** Close a card the builder started, then look for its folder.
   - **Should see:** The folder is gone and the work is on GitHub.
13. **Promise:** An open exploration's unused copy goes after the set days only when committed and on the code host; opening it makes it again.
   - **Did:** Not tried live; ran `copy-upkeep.test.ts`.
   - **Saw:** The tests pass.
   - **Verdict:** Not proven: it takes days of not being used.
   - **Look at:** An old exploration's prototype
   - **Try it:** Open an exploration you have not touched for over two weeks and start its prototype.
   - **Should see:** It starts again with your changes in it.
14. **Promise:** When Kobble cannot tell or saving fails, nothing is deleted and it says once which folder it kept and why.
   - **Did:** Not tried live: the line goes to the server's log, and the setup that would make saving fail was blocked.
   - **Saw:** The tests pass.
   - **Verdict:** Not proven: not seen on the running factory.
   - **Look at:** The server's log when a folder is kept
   - **Try it:** Look in the factory's log after finishing a card while offline.
   - **Should see:** One line naming the folder and why it stayed.
15. **Promise:** The hub does the same for a closed project: finished cards' folders go, and nothing without the board.
   - **Did:** Not tried live; ran `tidy-projects.test.ts`.
   - **Saw:** The tests pass.
   - **Verdict:** Not proven: no closed project with card folders was running under a hub.
   - **Look at:** A project whose factory is closed
   - **Try it:** Close a project that has finished cards, keep Kobble open for an hour, then look at its folders.
   - **Should see:** Folders of merged cards are gone, others stay.

### Feature check limited

No way to set the situations up: the automatic permission check blocked, twice, a script that would have made and aged card folders in this copy's demo project (first version also switched git hooks off and wrote a hook into the demo's code host; the second did neither). I did not rebuild it another way. To try by hand: promises 9 to 15 above.

### Fixed while checking

- `card-folders.test.ts` now also covers the nearly full disk the card names.

### Journeys

1. **Drop an exploration with unfinished work** (promise 8). Opened X-1, started A, added a file, pressed Drop. The page went to Explorations showing "2 dropped"; the drop request answered 200. The console showed one failed `/api/projects` (500) in the session; the requests around the Drop answered 200.
2. **A card's prototype after the card is Done** (promise 9). `prototype 44` (stopped by me after 90 seconds, it runs in the foreground), a file added, `card move 44 done`, server restarted, Factory page opened: #44 in Done, copy gone, work on the code host.

Made in the demo project: X-1 dropped, `proto/X-1-a` and `refs/kobble/saved/issue-44` on its code host, #44 moved to Done. The builder stayed off.

### Try it

- **Open:** /explorations

### Later

- The builder's doubts: full verify is the factory's; two computers with GitHub's saved-work refs and finding running programs on a Mac were not tried (Linux only).
- The sweep of merged copies can take a card's prototype without pushing commits made after the merge (they stay on its local branch).
- After a squash merge with the branch deleted, a finished card's commits count as unsaved and leave a `refs/kobble/saved/issue-<n>` on the code host (read from the code, not tried).
- The demo's `shop/.gitignore` does not list `node_modules`.

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** Dropping an exploration was seen keeping its unfinished work and clearing its folders. The builder's own card folders were only checked by automated tests. After your next merge or two, look that finished cards' folders are gone and stuck cards still have their work.
