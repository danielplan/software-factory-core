# #812 Card pictures travel with the card; screenshots are where agents look

Card: https://github.com/danielplan/software-factory-core/issues/812

## Plan and checks
The card's agreed plan. Checks: tests with a pretend gh and a local git origin
(attach, branch, missing, download), a real browser for named and unnamed screenshots.

## Found
- `blob/HEAD/…/pictures/` linked a file never put on main.
- Screenshots: a short name landed in the copy's top folder, an unnamed one in
  `factory/scratch/browser/`; both tried with the real browser in this copy.

## Reach
- Every GitHub card write with a picture: hand-off (card, split parts, rewrite), Sieve's
  hand-off (card body and comments).
- Every builder and check turn (`buildAgent`): pictures section; `card show`.
- The persona tests' recorder now shares the pass-through (`kobble/mcp-proxy.ts`).
- Kobble's card panel: cannot show a private repository's attachment (it could not
  show the old link either).

## Not proven
- A real hand-off on a private repository (no `gh` in a build session).

## Refactor
Reviewed the diff and its callers. Changed: the inside-the-factory-folder check is one
function (`inFactory`) for the card panel's route and the agents' files; GitHub's rendered
HTML is read with the same picture pattern; a stale comment. No behaviour change; type
check, lint, unused code, server borders and 163 nearby tests pass.

## Later
- Kobble's card panel could fetch attached pictures through the factory.

## Fix the checks
The real-browser screenshot test failed in the full run: its socket path was too long
inside the tests' own temporary folder (core #874). Main has since taken #874 back, so
`scripts/test-setup.mjs` is main's and the test passes without a fix. A test run in one
folder of its own would have to keep browser sockets outside it (`PWTEST_SOCKETS_DIR`).
One drawing-ways test failed once ("Invalid request") and passed alone and in the next
full run.

## Result (feature check)

What was built: at hand-off the drawing pictures go with the card (attached on
GitHub, else on the branch `factory/pictures`, else named as missing); builder
and check turns and `card show` get them as files; a screenshot with a short name
goes to the run's folder and every screenshot answer says its full path.

How to try it: hand off an exploration that has a drawing, open the card, then run
`software-factory card show <number>` and open the listed files.

Checked twice on 24 December: before the checks were fixed, and again after it
with the newest main.

### Proof

Not proven: promises 1, 2 and 3.

1. **Promise:** After a hand-off to GitHub, the drawing shows on the card and an agent on a fresh copy opens it.
   - **Did:** Ran the tests with a pretend `gh`. No real GitHub: the copy's board is on this computer and a check may not use `gh`.
   - **Saw:** Nothing was seen on a GitHub card.
   - **Verdict:** Not proven: needs a real private repository.
   - **Look at:** The drawing on a card in your private repository
   - **Try it:** With GitHub CLI 2.99 or newer, hand off an exploration with a drawing and open the card on GitHub. Then, on a second copy of the project, run `software-factory card show` with the card's number and open the file it lists.
   - **Should see:** The drawing on the card, and the same drawing in the file on the second copy.

2. **Promise:** When attaching fails, the drawing goes to the shared pictures branch, the card links there and an agent opens it.
   - **Did:** Ran `github-pictures.test.ts` (pretend `gh`, a local git repository as origin). This is a stand-in, not the test you asked for.
   - **Saw:** The tests pass. Nothing was seen on a GitHub card.
   - **Verdict:** Not proven: needs a real repository.
   - **Look at:** A card handed off when attaching does not work
   - **Try it:** Hand off an exploration with a drawing using a GitHub CLI older than 2.99, then open the card on GitHub and run `software-factory card show` with its number.
   - **Should see:** The drawing on the card, linked from the branch factory/pictures, and a file that opens.

3. **Promise:** When both ways fail, the hand-off still goes through and the card says which drawing is missing.
   - **Did:** Ran the same tests. This is a stand-in, not the test you asked for.
   - **Saw:** The tests pass. Nothing was seen on a GitHub card.
   - **Verdict:** Not proven: needs a real repository.
   - **Look at:** A card whose drawing could not be uploaded at all
   - **Try it:** With the older GitHub CLI, also run `git remote set-url --push origin /nowhere`, hand off, then undo it with `git remote set-url --delete --push origin /nowhere`.
   - **Should see:** The new card, with a line "Missing drawing" that names it.

4. **Promise:** A factory that keeps everything on one computer shows the drawing on the card and hands the agent the files.
   - **Did:** Added a drawing to the demo's exploration X-2, pressed Hand off, answered Doodle (real AI), opened card #908 on the Factory page, then ran `card show 908`.
   - **Mocked:** the drawing added to X-2 was written into the demo's board file; Doodle drew a second one itself.
   - **Saw:** Both drawings show on the card. `card show` listed `1.png` and `2.png` with their full paths, and `1.png` opened as the invoice drawing.
     ![the drawing on the card](factory/runs/issue-812-card-drawing.png)
   - **Verdict:** Proven: the card shows the drawings and the files open.

5. **Promise:** In a build and feature check, every screenshot, named or not, is found where the agent looks.
   - **Did:** In the first check today, ran the real builder on a demo card that asks for one screenshot named `readme-named.png` and one with no name, in each step with a browser. In this check, the same run could not start (too little free disk space, two tries); ran the test that drives the real browser through the factory with a named and an unnamed screenshot. The screenshot and builder code did not change in between.
   - **Saw:** In the builder run, the named one was saved in the run's folder and opened on the first try. The unnamed one was saved in `factory/scratch/browser/`; the answer gave its full path and it opened from there. When the check agent guessed the run's folder for it, as the card asked, the file was not there. The real-browser test passes now.
     ![the builder's named screenshot](factory/runs/issue-812-demo-builder-shot.png)
   - **Verdict:** Proven: each opens at the path the tool answers, seen with the real builder in the first check.

### Journeys

1. **A person hands off an exploration with a drawing.** Explorations, X-2, Hand
   off, answered Doodle's question, then asked it to take its own picks. "Handed
   off as card #908"; the card shows both drawings. No console errors on the
   Explorations page.
   ![the drawing added to the board](factory/runs/issue-812-exploration.png)
   ![Doodle after Hand off](factory/runs/issue-812-hand-off.png)
2. **The builder takes screenshots.** First check: see promise 5. This check: card
   #909 waited for room on the disk (9 GB free, 10 GB needed), so the builder was
   switched off again.
   ![card 909 waiting](factory/runs/issue-812-disk-full.png)

Also run: the picture, screenshot-name, browser-folder and try-out tests (28 pass).
Made in the demo project: a drawing on X-2, cards #908 and #909 (both left in the
backlog, with #48 and #49).

### Feature check limited

Needs a real GitHub repository and `gh`.

- The drawing on a GitHub card, and an agent on a second copy opening it: see promise 1.
- The shared pictures branch: see promise 2.
- The "Missing drawing" line: see promise 3.

### Later

- Kobble's own card panel cannot show a drawing attached in a private repository;
  it shows on GitHub.
- A screenshot with no name lands in `factory/scratch/browser/`; agents find it
  by the path in the answer.

### Try it

- **Open:** /explorations

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** Drawings and screenshots worked on a factory kept on one computer, but
  nothing was tried on real GitHub. If that part is wrong, a card is handed off
  without its picture; look at your next hand-off.
- Suggestion for every company: what a card shows travels with the card, and an agent
  gets it as a file, not as an address that may need a sign-in or a merge.
