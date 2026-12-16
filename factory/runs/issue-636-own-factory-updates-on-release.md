# Card #636: Kobble's own factory updates only on a release

Card: https://github.com/danielplan/software-factory-core/issues/636

## Plan and checks

Agreed plan is on the card. Built in this order:

1. Server: take away what restarted/rebuilt on a merge to main
   (`changesOwnSource`, `ownSource`, `buildPage`); the update path keeps
   `newKobble` and `oldKobble` (the release path).
2. Server: `ReleaseView.unreleased`, the merged pull requests since the
   running release's `v<version>` tag, only in Kobble's own repository.
3. Bin: the workspace server's `bin` is renamed `software-factory-source`
   (it clashed with the release's `software-factory`, so `npx software-factory`
   could be either); `software-factory` is now only the release.
4. Page: Settings > Updates says quietly "N changes merged, in the next
   release" (en/it/de). No button, no sidebar row.
5. Docs: `after-an-update.md`, `settings-and-updates.md`, README, versions,
   tutorial, lessons; decision 0097.

## Done

All five steps built and committed (code `0c200665`, docs `c3999ed4`).
Checked: the tests near the change (79 pass), type check, lint, dead code,
docs and size checks. Not run: the whole suite (the factory's), a real hub
restart, a screenshot (no addresses for this copy's page were in the session).

## Found

- The plan said `node_modules/.bin/software-factory` pointed at the
  workspace's source; in this copy it pointed at the release, in the owner's
  it depends on what npm linked last: both packages declared the command.
  Fixed at the root by renaming the workspace's bin (`software-factory-source`).
- `lefthook.yml` and the root `verify`, `check:docs` and `check:format`
  scripts use `software-factory`: they now run the release's checks, as they
  did here already. The hooks file is the core's to overwrite, so untouched.
- The released Kobble (0.15.39) reads its files with strict schemas. Main has
  since added fields to them (`handedOver` on plan lines #629; topic, about
  and detail on signal groups #628; `technical` on drawings): data written by
  the source with them would be refused by 0.15.39. So the first switch
  should be to a release made from main (it brings them), not 0.15.39.
- `check:borders:server` has 5 violations already on main (environment/open.ts
  and check.ts); not from this card.

## Refactor review

Reviewed the diff (`3e6f1230..HEAD`) against the plan and the callers of
`afterUpdate`, `servedUpdates`, `updatesOf`, `unreleasedChanges`,
`portOfKobble`. Nothing left in the code that only served running from
source (`changesOwnSource`, `ownSource`, `buildPage`, `isPageSource` and the
`run` call for the page build are gone; `run` is still used elsewhere in
`session-updates.ts`). The count lives in its own small helper in
`served.ts`, the git question beside `runsAnOldKobble` in
`running-kobble.ts`; no new library, no split worth making (files stay under
the limits; the pages that grew were trimmed in the docs commit).

One change: `updates-unreleased.test.ts` waited a fixed 50 ms for an
asynchronous count; it now polls up to two seconds for the value it expects
(three runs pass). No behaviour change.

Later: `check:borders:server` has 5 violations on main already
(`environment/open.ts`, `environment/check.ts`).

## Result (the feature check)

Checked by a checker that did not build it, in the running copy (page
http://127.0.0.1:20098, server http://127.0.0.1:20099, a demo project "Acme").

**What was built.** `npx software-factory` in this repository is only the
release the repository pins; the workspace's server declares
`software-factory-source` for running the source. The update path no longer
restarts or rebuilds on a merge to main (`changesOwnSource`, `ownSource`,
`buildPage` gone). Settings > Updates says quietly "N changes merged, in the
next release" (en/it/de). Docs and decision 0097 follow.

**How to try it.** Page: Settings > Updates. For Kobble's own repository the
count comes from `git rev-list --count --first-parent --merges
refs/tags/v<running version>..HEAD` (here, today: 9 merged since `v0.15.39`).
The process side is for the owner to try on their own hub (below).

### Proof

Not proven: promises 1, 2 and 3 (the running process), they need the owner's
own Kobble hub and a real release, which my copy cannot start. Promises 4 to 6
are proven.

The card's promises:

1. **Promise:** Merging or pulling changes to Kobble never updates, rebuilds or restarts
   the running factory.
   - **Did:** read the update path and ran `updates-restart.test.ts` ("an
     update that only changed Kobble's source never starts the factory again
     nor builds its page", "a Kobble on disk that is not the one running…").
   - **Saw:** 38 server and page tests pass. No running Kobble's own hub was
     there to merge into; the demo server runs the source on a made-up project.
   - **Verdict:** Not proven: only the tests show it, no person-visible run.
2. **Promise:** When a release is published, Kobble's own factory moves to it by itself,
   once no kobold is at work, like every other project.
   - **Did:** ran the restart tests ("a new Kobble waits until the kobolds are
     done", "where updates come by themselves, Kobble makes the upgrade's pull
     request … merges … the folder takes it at once").
   - **Saw:** they pass. A real release, GitHub and a hub were not available.
   - **Verdict:** Not proven: needs a real release on the owner's hub.
3. **Promise:** Started again by hand, it comes back on the released Kobble, even when the
   folder holds newer code.
   - **Did:** looked at `node_modules/.bin`: `software-factory` →
     `../software-factory/bin/software-factory.js` (the release),
     `software-factory-source` → the workspace's server. Resolved the release's
     `@software-factory/server` from its bin: it lands in
     `node_modules/software-factory/node_modules/@software-factory/server`
     (its own bundled copy), not `packages/server`. The restart re-runs
     `process.argv.slice(1)`, the same script.
   - **Saw:** the links and paths above; no server was started (not allowed
     here), so no served page or version in a browser.
   - **Verdict:** Not proven: the wiring is right, but the release was never
     seen serving its page here.
4. **Promise:** The builder still starts every card from the newest main.
   - **Did:** `git merge-base main HEAD` and `git rev-parse main`.
   - **Saw:** both `3e6f1230`, the newest main; the diff touches nothing of the
     builder's start.
   - **Verdict:** Proven: the branch started at main's tip.
5. **Promise:** Settings > Updates says quietly how many changes are merged ("7 changes
   merged, in the next release"), with no button and no row in the sidebar.
   - **Did:** opened Settings > Updates from the sidebar. The demo project is
     not Kobble's repository, so the real answer is `unreleased: 0` and the
     card says nothing. To see the line I changed that one field in the answer
     in the browser (7, then 1 and 12, then 3 with changes waiting): a
     stand-in for the count, not for the screen.
   - **Saw:** "7 changes merged, in the next release" in small grey text under
     the status; "1 change …" for one; no new button, no new sidebar row. With
     0, nothing is shown. At 390 px wide the line wraps cleanly.
     ![none](factory/runs/issue-636-updates-none.png)
     ![seven](factory/runs/issue-636-updates-seven.png)
     ![with changes waiting](factory/runs/issue-636-updates-waiting.png)
     ![phone](factory/runs/issue-636-updates-phone.png)
   - **Verdict:** Proven: the two pictures differ by exactly that line.
6. **Promise:** The line is in English, Italian and German.
   - **Did:** switched the language on Settings > This computer to Italiano
     and Deutsch (and back to "As the browser").
   - **Saw:** "1 modifica unita, nella prossima versione", "7 modifiche unite,
     nella prossima versione"; "1 Änderung zusammengeführt, in der nächsten
     Version", "7 Änderungen zusammengeführt, in der nächsten Version".
     ![it](factory/runs/issue-636-updates-it.png)
     ![de](factory/runs/issue-636-updates-de.png)
   - **Verdict:** Proven.

The card's "Checks" list, against these: the source command still runs the
source (`source-command.test.ts` passes; the demo page and server here are the
source); `npx software-factory` serving the release is promise 3.

### Journeys

1. **A person wants to see what waits for the next release.** Settings >
   Updates; 0, 1, 7, 12 merged. Happened as above. The console showed the same
   two errors on every page (a `<button>` inside a `<button>` in the Sprocket
   bar), none from this card; no failed requests.
2. **A person wants to read it in their language.** As promise 6.
3. **A person wants to update while changes wait for the next release.** The
   card with "New version on GitHub: 2 changes" and the Update button shows
   "3 changes merged, in the next release" under it: the two counts are
   different things (pulled from GitHub, or released), and the line is quiet
   enough, though the numbers sit close. Left as is, see Later.
4. **In reach, not in the card: the sidebar and Home.** The "changes ready"
   box in the sidebar and Home look as before; nothing new was added there.

Not compared with main side by side: the builder left no `before` pictures and
the card's screen is a one-line addition.

### For the owner to try (what I could not)

- On your own hub: stop it, start it with `npx software-factory . --port 4330`
  in this repository (an installed service that points at
  `packages/server/bin/software-factory.ts` keeps running the source until it
  is installed again). Merge a pull request touching `packages/`: nothing
  restarts and the page stays the same.
- The first release is a hurdle: 0.15.39 reads files with strict schemas, and
  main has fields it does not know (see "Found"). Switch to a release made
  from main, not to 0.15.39.
- The quiet line appears only in a release that contains this card.
- Make a release: the factory should upgrade, wait for the kobolds, restart and
  report the new version, with every project back.

### Feature check limited

Needs Kobble's own running hub and a real release, which a copy cannot start
(promises 1, 2 and 3 are Not proven above). The owner read this and asked to
send the card to review as it is (2026-12-16). Second look: the code is
unchanged since the first check; `node_modules/.bin/software-factory` still
points to the release (`--version` prints 0.15.39) and
`software-factory-source` to the workspace's server.

Parts not tried, and how to try them by hand (see "For the owner to try"):

- A merge to main touching `packages/`: the running hub's process and page
  stay the same, nothing restarts.
- A release: the factory upgrades, waits for the kobolds, restarts, reports the
  new version, and every project comes back.
- `npx software-factory . --port 4330` in this repository with newer source in
  the folder: it serves the release's page and reports the released version.

### Fixed while checking

Nothing.

### Later

- `docs/reference/features/settings-and-updates.md` lost two explanations
  unrelated to this card to fit a size limit: put back (see Knowledge base).
- `docs/reference/lessons/browser-tools-for-agents.md`: one line lost its
  indentation; it is how prettier writes that line (a line starting `--`), so
  nothing to fix.
- When changes wait to be pulled and changes wait for the release, the card
  shows both; the wording could say "released" more clearly.
- A `<button>` inside a `<button>` in the Sprocket bar (a console error on
  every page), not from this card.

## Knowledge base

Written in this card: decision 0097 (Kobble's own factory runs the release it
pins), `after-an-update.md` and `settings-and-updates.md` (how it runs and
the quiet count), README, versions page and the tutorial (`npx
software-factory` is the release, `npx software-factory-source` the source),
and a lesson in `leaving-nothing-running.md` (two packages declaring one
command). In the record-learnings step: the two explanations the size limit
had cut from `settings-and-updates.md` now have a page of their own,
`what-an-update-clears.md`, listed in the features index. `check-docs` passes.

Not recorded as a rule: the card waits in Review until a release made from
main is pinned here, because 0.15.39 refuses files main has since added fields
to (listed under Found); that is this card's order of work, not a lasting fact.

Suggestion for the factory core: none; the card is about Kobble's own factory.
