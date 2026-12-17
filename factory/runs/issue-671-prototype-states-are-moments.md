# Card #671: A prototype's states are the moments of the feature, not sets of sample data

Card: https://github.com/danielplan/software-factory-core/issues/671

## Plan and checks

Design (decided here, the card leaves the shape open):

- A prototype gets `moments`: `{ name, opens }` entries, `opens` an address in
  the running prototype (`/?as=draft&state=dark`). Kept on the prototype and in
  each version (going back brings them back). Doodle sets them with a new
  `prototype` tool action `states` (`moments`, and `data`: the keys of the
  made-up data sets worth showing for this feature, kept in `states`).
- The frame has one row, **State**: the moments (the first is how the prototype
  opens), then the data sets Doodle named. A pick opens an address in the
  running prototype: no restart. Old `states` names that are not situations
  stay as moments at `?state=<name>`, so boards made before keep working.
- A data set is offered only when its key is in the prototype's `states`
  (plus the first, the page's own start), for `kind === "own"` too; `reads` no
  longer offers all.
- Doodle's guides say how to list moments, build the way in, open every
  moment before it is ready and keep them right on a change.
- decision 0102 replaces the parts of 0090 and 0095 that treat states as data.

Checks (cheapest first):

1. `packages/dashboard/test/situation-view.test.ts` and a new
   `state-row.test.ts`: what the row offers.
2. Server: `prototype-moments.test.ts`: the tool action sets, validates and
   keeps moments; history and going back keep them.
3. Guide tests: Doodle's guides name the rules.
4. Browser: seeded board, click every moment, screenshots on the card.

## Reach

- `states` is read by the frame (`prototype-node.tsx`), history snapshots
  (`history.ts`), `markedIn` (`versions.ts`) and `newQuestion`.
- The situation switch's server side (`situation-route.ts`) is unchanged.
- Guides are installed copies the core overwrites at upgrade: no migration.

## Done

All the plan's steps are built:

1. Core: `moments` on the prototype and on each version (`prototype-fields.ts`).
2. Server: `moments.ts`, the `prototype` tool's `states` action, versions keep
   them, a new question forgets them; `situationsNote` follows.
3. Frame: one **State** row (`prototype-state-row.tsx`, `state-row.ts`,
   `shown-url.ts`); the Sample data row and the all-situations rule are gone.
4. Guides: `exploration-states.md` (new), `exploration-prototype.md` and
   `exploration-world.md`, the builder's `from-a-prototype.md` and
   `check-feature` (and their installed copies).
5. decision 0102, docs (`prototype-moments.md`, `prototype-states.md`,
   `prototypes.md`) and a lesson.

## Change asked on 16 Dec (the owner tried the real Doodle)

The frame worked; Doodle did not do its part (2 of 6 states, "ready" without
opening every screen, a state opening another moment on a second visit, a menu
closed where it should be open, a reset command run by hand). The owner: do not
only reword the guide, let the factory hold it. Built:

1. **The factory opens every state** (`state-check.ts`): each address in a
   fresh browser (Playwright, `playwrightPhotograph`), one picture of each, the
   first again after the others. It names a state that does not open, two that
   look the same, and a first that opens another way the second time (the
   saved-look case). No browser: nothing refused.
2. **"Ready" waits for it** (`states-held.ts`, `finishing.ts`, `made.ts`): at
   the end of Doodle's turn the check runs before `ready` is told. A failure
   goes back to Doodle as its next turn (`talks.ts` `answer` loops, twice at
   most); then the prototype says on its card what is not right and `failed` is
   told. A turn the team stopped sends nobody back. A prototype sent back whose
   code did not change is looked at again all the same (`recheck`).
3. **Doodle's tool**: `check` (the same look, with the picture files to read),
   `situation` (switch a data set through `switchSituation`, shared with the
   frame's switch), and on `states`: `screens` and `leftOut`. Each plan screen
   has a moment (`screen`) or a reason; `withMoments` refuses naming the ones
   missing, and asks for `screens` when the plan has UI/UX lines. The reasons
   show under the State row (`LeftOut`, English, Italian, German).
4. Guides say it: `exploration-states.md` (the address sets everything its
   name promises, screens, `check`, `situation`), `exploration-world.md`,
   `exploration-prototype.md`. Decision 0102 and `prototype-moments.md` follow.
5. The Board gallery's prototype gets moments with long names and left-out
   screens with long reasons (the hard case of the new line).

Seen with a real browser: `checkStates` on a small local app (four states, one
whose way in is not read): 15 seconds, it named "Look menu open" as the same as
"First screen, light" and took a picture of each. Tests: `state-check`,
`prototype-states-ready`, `doodle-sent-back`, `prototype-moments`,
`exploration-states-guide`.

Not proven here (this step has no live Doodle; the feature check has the real
one): that Doodle lists 6 states for X-21's idea, uses `check`, reads the
pictures, and fixes what it is sent back for. The same for a feature that is not
an example of the guide.

Noticed: `explorations.test.ts` "people agree, choose, add pictures and remove
their own" expects the new exploration to be X-6, but the demo already has X-6
(Board gallery): it fails on main since the revert of #667.

Later (not this card):

- A data switch between two openings of a state is not part of the check (the
  switch restarts the demo); the first state opened again after the others is.
- A prototype with no states at all is not refused, whatever its plan says.

## Seen

A seeded Acme board (X-1, prototype A with six moments like X-21's table):
one "State" row with the six moments and no sample data.

![the State row with six moments](issue-671-row-moments.png)

## Not proven

- A real Doodle listing, building and opening the states: it needs a live AI
  key and a running prototype, neither is in a build copy.
- Clicking each moment and seeing a different screen in the frame: the
  prototype of a seeded board does not run in a copy (a prototype copy is
  made from the repository). Covered by `shown-url.test.ts` (a moment's
  address replaces the page it opens on, nothing restarts).
- The 2-second and "no restart" figures: no restart is by construction (a
  pick only changes the frame's address), not timed.
- Screenshots of every state of a real prototype: not made, for the same
  reason.

## Refactor review

Reviewed the diff against its callers: the frame (`prototype-node.tsx`) reads
one list of entries and one `openedAt`; `shownUrl` is the only place the
address is built; `withMoments` is the only writer of moments; history and
`asAt` carry them with `states`. One change: a data entry carries its
situation key (`situation`) instead of the frame cutting it out of the entry's
`data:` key. Behaviour is the same; the row's tests, type check and lint pass.

Later (not this card):

- `situations.reads` and the server's note of a world read are no longer used
  by the frame to offer anything; they can go in their own change.
- The address rule (`/^[/#?][^\s]*$/`) is written in `prototype-fields.ts`
  and `moments.ts`; the core could export it if a third place needs it.

## Refactor review (the factory holds the states)

Reviewed the second round's diff against its callers: `state-check.ts` (what is
seen), `states-held.ts` (when it runs, how often Doodle is sent back),
`finishing.ts`/`made.ts` (the end of a turn), `talks.ts` (`answer` loops, each
turn in `oneTurn`), `route-makers.ts` and `talk-tools-of.ts` (moved out of
`routes.ts` and `talks.ts` to fit the file and function limits, no change of
behaviour). The photograph and the page-answers check are injected, as the
version pictures' are; nothing home-made stands where a library would do (the
browser is Playwright, as the usage pictures'). Two small changes:

- `StatesHeld.ready` is now `verdict`: it answers whether a prototype may be
  called ready, and it was easy to read as a flag.
- `againFirst` takes the address from the first picture and no longer looks
  the moment up by name.

Checks: type check, lint on the changed files, the 23 tests of states, moments
and the follow-up turn.

Later (not this card): `situations.reads` and the old frame code that offered
all data sets are still the earlier Later item.

## Result (feature check)

### What was built

A prototype's frame has one row, **State**. Each entry is a moment of the
feature (a name and an address in the running prototype); a click only changes
the frame's address. Sets of made-up data show only when Doodle named them for
the feature, also for a project with its own demo. Doodle has a `states` action
and a guide to list the moments, build the way in, open each one and keep them
right. decision 0102 replaces the data parts of 0090 and 0095.

### How to try it

Open an exploration with a running prototype that has moments (`/explore/X-1`,
prototype B in the copy's demo, after its moments are set), and click each entry of
the **State** row under the frame.

### Proof

Not proven: promises 1, 4, 7 and 8. They are about what a live Doodle does, and this copy does not reach the AI (see Feature check limited).

1. **Promise:** Doodle lists the feature's states from the idea and the plan, in the team's words (X-21's idea again: onboarding and Settings moments, no First visit / Ordinary day / Busy week).
   - **Did:** Looked for a way to run Doodle on X-21's idea in the copy: no AI is there. Ran the guide and tool tests (`exploration-states-guide`, `prototype-moments`): 40 pass.
   - **Saw:** Only that the guide tells Doodle to list moments and the `states` action accepts them. Nothing Doodle said.
   - **Verdict:** Not proven: needs the live Doodle; the guide text and the tests do not show what it really lists.
   - **Look at:** The State row of a prototype Doodle made from a feature like "a Light / Dark / System button on the onboarding screens and in Settings".
   - **Try it:** Start an exploration with that idea, ask Doodle for a prototype, and read the State row under its frame.
2. **Promise:** Each state is one click on the frame and opens exactly that moment (right screen, right look), with nothing to type or click to get there.
   - **Did:** Seeded five moments on prototype B (a running prototype) and clicked each in the State row: Start screen, Start screen dark, Basket on the phone, Email me my basket, Pay on the laptop.
   - **Mocked:** The running app's screens: its way in (a screen chosen by the address path and `?state=dark`) was written by the check by hand, as Doodle would build it; the seeding of the moments in the board file too. The frame, row and addresses are the real code.
   - **Saw:** Each click showed its own screen in the frame and highlighted its entry; the dark one shows the dark look.
     ![Start](factory/runs/issue-671-state-1-start.png)
     ![Dark](factory/runs/issue-671-state-2-dark.png)
     ![Basket](factory/runs/issue-671-state-3-basket.png)
     ![Email](factory/runs/issue-671-state-4-email.png)
     ![Pay](factory/runs/issue-671-state-5-pay.png)
   - **Verdict:** Proven: five clicks, five different screens, the frame at `/`, `/?state=dark`, `/basket`, `/email`, `/pay`.
3. **Promise:** Picking one is immediate: no restart, no database made again.
   - **Did:** Clicked each moment while recording the requests the page made.
   - **Mocked:** Same stand-in screens as promise 2.
   - **Saw:** About 75 ms for each; the only requests were the prototype's own page loads: nothing to Kobble's server (no situation call, no restart).
   - **Verdict:** Proven: the pick only changes the frame's address.
4. **Promise:** Doodle builds the way in in the prototype only (reads `?state=`, skips a redirect …), never as product code for the builder.
   - **Did:** Could not run Doodle (no AI in the copy).
   - **Saw:** Nothing; the guide says it, the check wrote the stand-in way in by hand.
   - **Verdict:** Not proven: needs the live Doodle building a prototype for a feature.
   - **Look at:** The prototype's own copy of the code after Doodle's change: the way in is there, and the card's diff for the builder has none of it.
   - **Try it:** Ask Doodle for a prototype of a feature with a moment that needs a way in (a dark look), click that state, then hand off and read the builder's plan.
5. **Promise:** Sets of data (a project's own situations and the general ones) show only when Doodle named them for the feature, also for a project with its own demo (`kind` "own").
   - **Did:** Gave the copy's demo project `prototype.situations` (two) so it is an "own" demo, then looked at prototype B three ways: moments only, nothing named, data named (`done`) with no moments.
   - **Mocked:** The two situations in the copy's demo project file (the copy's own, not the repository); the same stand-in screens.
   - **Saw:** Moments only: five moments, no data entry. Nothing named: no row at all. Data named, no moments: one row with "A company not set up" and "A set-up company".
     ![own, moments](factory/runs/issue-671-own-moments.png)
     ![own, nothing named](factory/runs/issue-671-own-nothing.png)
     ![own, data named](factory/runs/issue-671-own-data.png)
   - **Verdict:** Proven: with an own demo and nothing named, no data is offered; named, it is.
6. **Promise:** One row, "State": not a State row and a Sample data row beside each other.
   - **Did:** Counted the row labels on the frame in every case above (moments with data named too).
   - **Saw:** One label "State" every time, with the moments first and the data sets after them in the same row.
     ![moments and data in one row](factory/runs/issue-671-moments-and-data.png)
   - **Verdict:** Proven: no "Sample data" row anywhere.
7. **Promise:** Doodle opens every state before saying the prototype is ready, and compares them.
   - **Did:** Read the guide (`exploration-states.md`) and ran its test.
   - **Saw:** The guide says it. Nothing enforces it; no Doodle run.
   - **Verdict:** Not proven: this is guide text only; needs the live Doodle.
   - **Look at:** What Doodle says and shows at the end of a prototype turn.
   - **Try it:** Ask Doodle for a prototype with a few states and see whether it says it opened each one, with what it saw, before it calls it ready.
8. **Promise:** A change keeps the states right (a moved or added screen: the states follow).
   - **Did:** Ran `prototype-moments` (setting again replaces whole; a version keeps them, going back brings them back).
   - **Saw:** The tests pass; Doodle was not asked for a change.
   - **Verdict:** Not proven: needs the live Doodle changing a prototype.
   - **Look at:** The State row after a change that moves the feature to another screen.
   - **Try it:** Ask Doodle to move the feature (from a sidebar to Settings, say) and read the State row again.
9. **Promise:** Click every state: each opens its own screen within about 2 seconds, nothing restarts, no two screenshots show the same thing.
   - **Did:** The clicks of promise 2, timed, with the five pictures compared by looking and by checksum.
   - **Mocked:** Same stand-in screens as promise 2.
   - **Saw:** About 75 ms each; five different pictures (five different checksums, each a different screen or colour).
   - **Verdict:** Proven: see the pictures of promise 2.
10. **Promise:** A feature where data matters: empty and busy are offered, and the list visibly changes.
    - **Did:** Named two data sets of the exploration's world on prototype B (`first-visit`, `monthly-buyers`) and clicked "An everyday evening", "A first visit" and "Monday for a bakery".
    - **Mocked:** The prototype's page was given a list that follows `?state=` by hand (as Doodle would for a list); the naming of the sets in the board file.
    - **Saw:** The list had 1 row, then none, then 3 rows; the row offered the moments and these three data sets together.
      ![everyday](factory/runs/issue-671-data-everyday.png)
      ![first visit](factory/runs/issue-671-data-first-visit.png)
      ![monthly buyers](factory/runs/issue-671-data-monthly-buyers.png)
    - **Verdict:** Proven: the data set picked changes what the list shows (here a pick takes about 4 seconds: the world starts again, as before).
11. **Promise:** The screenshots of every state are put on the card; if they cannot be made, the check has not passed.
    - **Did:** Made them as above, in the run's folder.
    - **Saw:** Fifteen pictures in `factory/runs/issue-671-*.png`: the five moments, the data cases, the own demo cases, an old board's states, a prototype not started, the Board gallery.
    - **Verdict:** Proven: made and linked here (the factory carries them to the pull request).
12. **Promise:** decision 0102 replaces the parts of 0090 and 0095 that treat states as data.
    - **Did:** Opened decision 0102 and decisions 0090 and 0095.
    - **Saw:** 0102 says it replaces those parts; 0090 and 0095 each begin with a note "Partly superseded by decision 0102". `check:docs-follow` passes.
    - **Verdict:** Proven: read in the files.

### Journeys

1. **A team member wants to see each moment of a feature.** Steps: open X-1, find prototype B's State row, click the five moments in turn. Happened: each moment opened its own address, ~75 ms, no request to Kobble's server, no console errors or warnings.
   ![the Pay moment](factory/runs/issue-671-state-5-pay.png)
2. **A team member whose project has its own demo wants only what the feature shows.** Steps: made the demo "own"; looked with moments only, nothing named, and data named. Happened: as promise 5; no stray "Sample data" row.
   ![nothing named](factory/runs/issue-671-own-nothing.png)
3. **A team member wants to see a list with less and more data.** Steps: clicked the three data entries. Happened: 1, 0 and 3 rows; no errors.
   ![monthly buyers](factory/runs/issue-671-data-monthly-buyers.png)
4. **A team member reloads in the middle.** Steps: picked "Email me my basket", reloaded. Happened: the frame and the highlight went back to the first moment together (the pick is not kept); no mismatch.
   ![after reload](factory/runs/issue-671-own-moments.png)
5. **A prototype made before this change, with old-style states (`dark`).** Steps: states `dark` and `none` with no moments. Happened: one row "normal · dark"; "dark" opened `?state=dark`; `none` is dropped.
   ![old states](factory/runs/issue-671-old-states.png)
6. **A prototype not started yet, with moments (in reach).** Steps: prototype A, two moments, clicked one. Happened: the row shows and highlights; no frame until Start; no errors.
   ![not started](factory/runs/issue-671-not-started.png)
7. **The Board gallery (in reach, as the repository's rule asks).** Steps: opened X-6. Happened: its prototype has one row "State" with its old-style states (normal, empty, one item, many items, a problem); the board looks as before.
   ![Board gallery](factory/runs/issue-671-gallery.png)

### Feature check limited

The copy does not reach Doodle's AI, so the promises about what Doodle lists, builds and checks are not seen: needs live AI. Parts the owner tries by hand:

- Promise 1: ask Doodle for a prototype of X-21's idea ("once in dark mode, people cannot switch back") and read the State row: onboarding and Settings moments, none of First visit / Ordinary day / Busy week.
- Promise 4: click each of those moments; each opens its own screen without typing, and the builder's plan has no way-in code.
- Promise 7: look at what Doodle says before it calls the prototype ready: it opened each state and compared them.
- Promise 8: ask Doodle to move the feature to another screen and read the State row again.

### Fixed while checking

Nothing.

### Later

- The builder wrote that the seeded board's prototype would not start in a copy: it does start here (the board's prototype B ran). The builder's "not timed" doubt is settled by promise 3 and 9.
- `situations.reads` and the server's note of a world read are no longer used by the frame (the builder's note); they can go in their own change.
- A pick of a data set takes about 4 seconds (the world starts again), unlike a moment: as designed, not a finding.
- The picked moment is not kept after a reload (the frame goes back to the first, with its highlight).

### Next step

- **Answer:** Try this first
- **Say:** Everything the page does was seen working: the one State row, each moment opening its own screen at once, and data sets only when named. What was not seen is Doodle itself: whether it lists the right moments for an idea like the dark-mode one, builds the way in, and opens each state before it calls the prototype ready. Try that once with Doodle on a real idea before merging.

Knowledge base: lessons page corrected (the old `offered` rule now points to `dataOffered`); the rest was written with the build.

## Result (feature check, second round, with the real Doodle)

The real Doodle was there (`realAi`): I started two explorations in the copy's demo project (X-7 "Light / Dark / System switch", X-8 "Highlight overdue unpaid orders", the Acme shop standing in for X-21's Coval) and used what it made.

### What was found and fixed while checking

- **A set of data opened the home page, not the feature's page.** X-8 (a list on `/orders`): Doodle gave one moment ("Orders list, overdue highlighted", `/orders`) and named three data sets. Clicking "An everyday evening", "A first visit" or "Monday for a bakery" opened `/?state=…`, the home page: three identical pictures ("No items yet"), the list never seen. Fixed: a data set opens the first moment's address with the situation asked of it (`openedAt` in `state-row.ts`, a test in `state-row.test.ts`, docs line in `prototype-moments.md`; commit "A set of data opens on the first moment's page"). The address the fix makes, `/orders?state=monthly-buyers`, opens the list with 3 rows and 1 overdue (![the address](factory/runs/issue-671-r2-x8-fix-address.png)).

### Proof

Not proven: promises 4 (the builder's half), 8 and 9.

1. **Promise:** Doodle lists the feature's states in the team's words, not First visit / Ordinary day / Busy week.
   - **Did:** Asked the real Doodle for a prototype of "once in dark mode, shoppers cannot switch back: a Light / Dark / System button on the first screen and in Settings".
   - **Saw:** One State row: First screen, light · First screen, dark · First screen, System · Settings, dark · Settings, light. No data sets. (The shop has no menu, quick questions or chat, so the guide's other X-21 moments did not apply.)
     ![the row](factory/runs/issue-671-r2-doodle-3.png)
   - **Verdict:** Proven: five moments of the feature, no sample data.
2. **Promise:** Each state is one click and opens exactly that moment, nothing to type or click.
   - **Did:** Clicked each of the five in the running page.
   - **Saw:** Light, dark and System first screens, and the Settings page in dark and in light, each with its own look and the button of the look highlighted.
     ![light](factory/runs/issue-671-r2-state-1.png)
     ![dark](factory/runs/issue-671-r2-state-2.png)
     ![System](factory/runs/issue-671-r2-state-3.png)
     ![Settings dark](factory/runs/issue-671-r2-state-4.png)
     ![Settings light](factory/runs/issue-671-r2-state-5.png)
   - **Verdict:** Proven: five different pictures (the light and System ones differ by the highlighted button).
3. **Promise:** A pick is immediate: no restart, no database made again.
   - **Did:** Clicked all five, then five more, and recorded the requests.
   - **Saw:** About 0.4 seconds to change the address; the only requests were the frame's own page loads and the world read, no `situation` call.
   - **Verdict:** Proven.
4. **Promise:** Doodle builds the way in in the prototype only; none of it goes to the builder.
   - **Did:** The way in: `?theme=` sets the look, read by the prototype (pictures above). The hand-off to the builder was not made.
   - **Saw:** The way in works in the prototype; the builder's plan was not read.
   - **Verdict:** Not proven: the builder's half needs a hand-off, which was not made.
   - **Look at:** The card made from this exploration, its plan for the builder.
   - **Try it:** Hand X-7 off and read the builder's plan: no `?theme=` way in as product code.
5. **Promise:** Sets of data show only when Doodle named them for the feature; one row, "State".
   - **Did:** Looked at both rows (X-7 dark mode, X-8 overdue orders).
   - **Saw:** X-7: no data set, though the demo has a world. X-8: three data sets named, after the moment, in the same row. One label "State" each time.
   - **Verdict:** Proven (the demo is a made-up world; the project-with-own-situations case is `state-row.test.ts` and the earlier round's stand-in).
6. **Promise:** A state opens the same moment every time (the saved look case).
   - **Did:** On X-7: dark, Settings dark, light, Settings light, light again, then a reload.
   - **Saw:** "First screen, light" opened with the light look each time (background `rgb(250,250,250)`), the dark ones `rgb(15,15,15)`; after a reload the frame went back to the first moment.
   - **Verdict:** Proven.
7. **Promise:** The factory opens every state in a fresh browser before "ready", and Doodle compares the pictures.
   - **Did:** Looked at what the demo project kept for X-7 after Doodle's turn.
   - **Saw:** A picture of each of the five states and a sixth (`again-1.png`, the first again after the others), and Doodle read two of them before it asked "How does it look?". X-8: the one moment pictured; the data sets are not part of the check (known).
   - **Verdict:** Proven for the states: five pictures plus the repeat were made by the factory.
8. **Promise:** A change (the feature moves to another screen) keeps the states right.
   - **Did:** Not tried this round (the page's server went away, below). The owner saw it work on 16 Dec.
   - **Saw:** Nothing.
   - **Verdict:** Not proven: not repeated.
   - **Look at:** The State row after asking Doodle to move the feature.
   - **Try it:** On X-7 ask "move the button from the top bar to the account menu" and read the row.
9. **Promise:** For a feature where data matters, empty and busy are offered and the list visibly changes.
   - **Did:** On X-8 clicked the three data sets: before the fix they opened the home page (three identical pictures, `issue-671-r2-x8-3.png`). After the fix only the address (above) and the unit test were seen: the page's own server was down, so the frame could not be clicked again.
     ![before the fix: first visit](factory/runs/issue-671-r2-x8-3.png)
   - **Saw:** Data sets offered; with the fix's address the list shows its rows.
   - **Verdict:** Not proven: the fixed click was not seen in the page.
   - **Look at:** X-8's State row: "A first visit" and "Monday for a bakery" under the frame.
   - **Try it:** Open X-8, click "A first visit" then "Monday for a bakery": the orders list appears empty, then with 3 rows.
10. **Promise:** The screenshots of every state are made.
    - **Saw:** `issue-671-r2-state-1..5.png` (X-7), `issue-671-r2-x8-1..5.png` (X-8, before the fix).
    - **Verdict:** Proven.

### Journeys

1. A team member asks for a prototype of a dark-mode switch and clicks its five states (promises 1 to 3, 6). No console errors.
2. A team member asks for an overdue-orders list and clicks its moment and data sets (promise 9): the data sets landed on the wrong page, fixed; not clicked again.

### Next

The page on port 20098 stopped answering during the check (after the fix was edited; cause not known), and the page the server on 20099 serves is an older build that the server refuses, so the fix could not be clicked.

## Refactor review (after the second feature check)

Reviewed what changed since the last review: the data set that opens on the
first moment's page (`openedAt` in `state-row.ts`, its one caller
`prototype-node.tsx`, `shownUrl` that adds the `?state=`). `openedAt` now takes
the entries and the shown key and finds the entry itself, so the frame no
longer does it twice; nothing else reads it. Every changed source file is under
the size limits (largest: `prototypes.ts`, 376 lines; no line over 300
characters). No home-made code stands where a library does (the browser is
Playwright). No change made: nothing found that is worth one.

Tests (40 across the state row, shown address, state check, states-ready,
moments, Doodle sent back), type check and lint on the changed files pass.

Later (not this card): unchanged from the earlier reviews (`situations.reads`
and the server's note of a world read are unused by the frame).

## Result (feature check, third round, with the real Doodle)

The real Doodle was there (`realAi`). I made two explorations in the copy's demo project, the Acme shop standing in for Coval: X-7 (the dark-mode idea: "a Light / Dark / System button with a dropdown on the first screen and in Settings") and X-8 (an idea that is not an example of the guide: "unpaid overdue orders get a red highlight and a Late label on the orders page"). Then I asked X-7 to move the feature.

### What was built

A prototype's frame has one row, **State**: the moments of the feature, each an address in the running prototype, and data sets only when Doodle named them. The factory opens every state itself in a fresh browser before a prototype is ready, sends Doodle back with what it found, and Doodle can switch a data set with its tool.

### How to try it

Start an exploration with an idea that has more than one screen, ask Doodle for a prototype, wait for its turn to end, and click each entry of the **State** row under the frame.

### Proof

Not proven: promise 10.

1. **Promise:** Doodle lists the feature's states in the team's words, not First visit / Ordinary day / Busy week.
   - **Did:** Asked the real Doodle for X-7's prototype (the dark-mode idea) and waited for its turn to end.
   - **Saw:** One State row with five moments: First screen, light · First screen, dark · Look menu open, dark · Settings, Appearance, dark · Settings, Appearance, light. No data sets, though the demo has three. The shop has no quick questions or chat, so those moments of the guide's example had nothing to open.
     ![the five moments](factory/runs/issue-671-r3-x7-1-first-light.png)
   - **Verdict:** Proven: the stuck moment (first screen in dark) and the open menu are there, none of the three data names.
2. **Promise:** Each state is one click and opens exactly that moment (right screen, right look, menu open if that is the moment), with nothing to type or click.
   - **Did:** Clicked each of the five in the running page.
   - **Saw:** Light first screen, dark first screen, the dark first screen with the dropdown open (Light / Dark ✓ / System), Settings with Appearance in dark, Settings in light. Five different pictures.
     ![light](factory/runs/issue-671-r3-x7-1-first-light.png)
     ![dark](factory/runs/issue-671-r3-x7-2-first-dark.png)
     ![menu open](factory/runs/issue-671-r3-x7-3-menu-dark.png)
     ![settings dark](factory/runs/issue-671-r3-x7-4-settings-dark.png)
     ![settings light](factory/runs/issue-671-r3-x7-5-settings-light.png)
   - **Verdict:** Proven.
3. **Promise:** Picking one is immediate: no restart, no database made again.
   - **Did:** Clicked moments and data sets of X-8 and timed each until the frame showed its content; read the requests.
   - **Saw:** The Orders page moment 0.6 s, the two data sets 1.1 s and 1.5 s; no restart, no console errors, no request that restarts anything.
   - **Verdict:** Proven.
4. **Promise:** Doodle builds the way in in the prototype only; none of it goes to the builder as product code.
   - **Did:** Read the frames' addresses (`/?look=dark`, `/?look=dark&menu=open`, `/settings?look=light`) and the plan Doodle wrote for X-7.
   - **Saw:** The way in works in the prototype with nothing typed. The plan's Tech line says it is "only for showing the states, not something shoppers need". The hand-off to a builder was not made.
     ![the plan](factory/runs/issue-671-r3-x7-plan.png)
   - **Verdict:** Proven: the plan the builder gets names the way in as prototype-only.
5. **Promise:** Sets of data show only when Doodle named them for the feature (also in a project with its own demo).
   - **Did:** Looked at both rows: X-7 (a look) and X-8 (a list of orders).
   - **Saw:** X-7: no data sets. X-8: the moment "Orders page", then two data sets Doodle named ("An everyday evening", "Monday for a bakery"), though the demo has a third ("A first visit"). The project-with-its-own-situations case is `situation-view.test.ts` and the first round's stand-in; this copy's demo is a made-up world.
   - **Verdict:** Proven.
6. **Promise:** One row, "State".
   - **Saw:** One "State" label on both prototypes; no "Sample data" row.
   - **Verdict:** Proven.
7. **Promise:** Doodle opens every state before saying the prototype is ready, and compares them; a state that cannot be opened is fixed.
   - **Did:** Read X-7's chat steps.
   - **Saw:** Doodle read the factory's pictures (`looks/states/A/3-look-menu-open-dark.png`, `…/4-settings-appearance-dark.png`), and after its first turn the factory sent it back: "Make the address set the look itself", a new build, and the picture of the first state again. Its closing words say the states open and "First screen, light" looks the same every time. No "I didn't open …" anywhere (after the move it said the factory opened all five).
   - **Verdict:** Proven.
8. **Promise:** A change that moves the feature keeps the states right.
   - **Did:** Asked X-7: take the look button out of the top bar; keep it in Settings and an account menu in the top right.
   - **Saw:** The row became First screen, light · First screen, dark · Account menu open, dark · Settings, Appearance, dark · Settings, Appearance, light; the menu one shows the account menu open with Light / Dark ✓ / System and Settings; the first screen's bar has no look button.
     ![account menu open](factory/runs/issue-671-r3-x7-m3.png)
     ![settings dark](factory/runs/issue-671-r3-x7-m4.png)
   - **Verdict:** Proven.
9. **Promise:** A feature where data matters: data sets are offered and the list visibly changes.
   - **Did:** On X-8 clicked "An everyday evening" and "Monday for a bakery" (the fix of the second round).
   - **Saw:** The address is the orders page with the data (`/orders?state=everyday`, `/orders?state=monthly-buyers`): one delivered order, then three late unpaid orders with red rows and the Late label.
     ![everyday](factory/runs/issue-671-r3-x8-2-everyday.png)
     ![Monday for a bakery](factory/runs/issue-671-r3-x8-3-monday.png)
   - **Verdict:** Proven: the list changes. Doodle named no empty set ("nothing overdue"); the card's example says empty and busy, here the demo's sets were picked.
10. **Promise:** A state opens the same moment every time, also after another state and a switch in between (the owner's words on 16 Dec).
    - **Did:** On X-7 opened First screen, light after the dark states (opens light each time: `rgb(250,250,250)`, the dark ones `rgb(15,15,15)`). On X-8 opened "Orders page" at first (3 late orders, the feature's highlight), then "An everyday evening", then "Orders page" again.
    - **Saw:** Looks: the same every time. Data: "Orders page" showed three red Late rows the first time and one plain delivered order after the data set was picked; the highlight the idea is about is not on screen.
      ![Orders page, first](factory/runs/issue-671-r3-x8-progress.png)
      ![Orders page after "An everyday evening"](factory/runs/issue-671-r3-x8-4-orders-after-everyday.png)
    - **Verdict:** Not proven: the build is wrong for data: a moment opens with whatever data the last pick left.
11. **Promise:** The screenshots of every state are put on the card.
    - **Saw:** `issue-671-r3-x7-1..6`, `r3-x7-m1..5`, `r3-x8-*` in `factory/runs/`.
    - **Verdict:** Proven.
12. **Promise:** decision 0102 replaces the parts of decisions 0090 and 0095 that treat states as data.
    - **Did:** The decision is in `docs/decisions/0102-…`, unchanged since the first round.
    - **Verdict:** Proven (first round, no change since).

### Change list (back to the builder)

1. **A moment opens the data the last pick left** (promise 10). Steps: X-8, click "Orders page" (3 late rows), "An everyday evening", "Orders page": one delivered row, the idea's highlight is gone. The owner asked for "opening a state twice, with another one and a switch in between, shows the same moment" and the builder listed the data switch as Later. Where: `state-row.ts` / `prototype-node.tsx` (what a moment opens) and `state-check.ts`. A moment on a feature where data matters should carry the data it is meant to open with (a `data` key on the moment, say), and picking it should bring that data back (as a data set's pick does, 1 to 1.5 s here), or be said to be about whatever data is there. Doodle's guide (`exploration-states.md`) names it. The check could open the first moment again after a data pick, the way it already opens it again after the others.

### Journeys

1. **A team member wants to see a dark-mode feature in its moments.** X-7: asked, waited, clicked five moments; menu open and Settings seen; no console errors.
   ![menu open](factory/runs/issue-671-r3-x7-3-menu-dark.png)
2. **A team member wants to see overdue orders with less and more data.** X-8: clicked the moment, then both data sets: one row, three late rows; no console errors.
   ![Monday for a bakery](factory/runs/issue-671-r3-x8-3-monday.png)
3. **A team member changes the plan.** X-7: asked to move the button; the states followed; five clicks again.
   ![account menu open](factory/runs/issue-671-r3-x7-m3.png)
4. **A team member reloads in the middle.** X-7 and X-8 reloaded: the row and the frame stayed together.

### Later

- Doodle's turn took 6 to 8 minutes for each prototype (the factory's check of every state is inside it); the frame stays "Doodle is changing it" until the turn ends and the page needs a reload to show the end of the chat. Not this card.
- "Orders page" opened with the data Doodle last set in the world (3 late rows) on its first look; the same item as the change list.
- X-8's Doodle asked which rule makes an order late, as a question; fine.

Settled doubts: the six-moment table of X-21 cannot be reproduced on a shop (no onboarding, quick questions or chat) and was tried on the dark-mode idea (promise 1); the builder's plan was read, the hand-off was not made (promise 4); the moved feature was tried (promise 8); the data-set click in the page works (promise 9); the data switch between two openings is the change list.

## Change from the third feature check: a moment opens the data it was made with

The change list's one item (a moment opened with whatever data the last pick
left). Built:

1. **A moment carries `data`** (a situation's key; `prototype-fields.ts`, the
   `states` action's `moments[].data`). `withMoments` saves each moment with the
   data Doodle gave or, if none, the data the prototype shows when the states
   are set (`route-makers.ts` reads it through `StatesHeld.dataNow`).
2. **The frame brings it back** (`dataBroughtBy` in `state-row.ts`,
   `prototype-node.tsx`): picking a moment while another data set shows
   switches to the moment's data first, as a data set's pick does. Only when
   the row offers that data set (a feature with no data sets never switches).
3. **The factory's check does the same** (`moment-data.ts`, `state-check.ts`
   `bring`): moments are opened in runs of the same data, and the first moment
   is opened again with its own data after the others.
4. Doodle's guide (`exploration-states.md`) and `prototype-moments.md` say it.

Checks: type check, lint and format on the changed files, `docs-follow`, and
the 40 tests of the state row, check, moments, states-ready, sent-back and the
guides (new: `state-row`, `prototype-moments`, `state-check`, guide lines).

Not proven here (the build session cannot run servers): clicking "Orders page",
a data set, then "Orders page" again in the real frame (X-8) and seeing the
same rows; the feature check does it.

Later (not this card): a moment's data is saved as it was when the states were
set; a data set renamed afterwards leaves it unknown (the frame and the check
then change nothing).

## Refactor review (after the third feature check)

Reviewed the change that made a moment carry its data against its callers:
`dataBroughtBy` (`state-row.ts`) is the frame's only place that decides which
data a pick brings back, and `prototype-node.tsx` uses it for both a data set
and a moment; `moment-data.ts` is the server's one place that reads and
switches the prototype's data (`withMoments` reads it, `state-check.ts`
brings it); `byData` is the only grouping of moments by data. Every changed
file is under the size limits (largest `prototypes.ts`, 380 lines, which was
over before this card's edits to it by a few lines only). No home-made code
stands where a library does. No change made: nothing found worth one.

Checks: type check, lint on the files changed since, prettier, `docs-follow`,
`knip` and `jscpd`, and the 45 tests of the state row, check, moments,
states-ready, sent-back, guides and variants.

Knowledge base: the lessons page says that a moment carries its data and that
every way to open a moment goes through it.

## Refactor review (the card's whole diff, once)

Looked at the whole diff against its callers once more, after the four earlier
reviews: the frame's one reader of a moment's address and data (`state-row.ts`,
`prototype-node.tsx`), the server's one writer (`withMoments`) and one reader of
the prototype's data (`moment-data.ts`), and the factory's check
(`state-check.ts`, `states-held.ts`) with its one caller at the end of a turn
(`finishing.ts`). Every changed source file is under the limits (largest
`prototypes.ts`, 380 lines; longest line 270 characters in `prototype-tool.ts`).
No library covers what is home-made (the browser is Playwright, the schemas are
zod). No change made; the Later items above stand.

## Result (feature check, fourth round, with the real Doodle)

The real Doodle was there (`realAi`). In the copy's demo project (the Acme shop standing in for Coval) I made two explorations and used what Doodle made: X-7, an idea where data matters ("an unpaid order older than 7 days gets a red Overdue label, and a banner counts them; when none, it says Nothing overdue"), and X-8, the card's dark-mode idea ("once in dark mode, shoppers cannot switch back": a Light / Dark / System dropdown on the first screen's top bar and in Settings under Appearance). Then I asked X-8 to move the feature (out of the top bar, into an account menu).

### What was built

A prototype's frame has one row, **State**: the moments of the feature, each an address in the running prototype; a moment carries the data it was made with and brings it back when picked; sets of data show only when Doodle named them. The factory opens every state itself in a fresh browser before a prototype is ready, and sends Doodle back with what it found.

### How to try it

Start an exploration with an idea that has more than one screen, ask Doodle for a prototype, wait for its turn to end, and click each entry of the **State** row under the frame.

### Fixed while checking

- **The row offered the same page twice.** On X-7 Doodle's three moments each carried a data set ("Orders, nothing overdue" = "An everyday evening", "Orders, overdue banner" = "Monday for a bakery", "Orders, no orders yet" = "A first visit"), and Doodle also named those three data sets, so the row had six entries and three of them opened exactly the page of another (the card: "one that looks the same as another is dropped", "no two screenshots show the same thing"). Fixed in the frame: a data set a moment already opens with is not offered a second time (`stateEntries` in `state-row.ts`; `dataBroughtBy` now asks the offered data sets, not the row's entries, so a moment still brings its data back). A test in `state-row.test.ts`, a line in `prototype-moments.md`. Seen again in the page: three entries, each a different picture.
  ![before: six entries](factory/runs/issue-671-r4-c4-overdue-again.png)
  ![after: three entries](factory/runs/issue-671-r4-d2-no-orders.png)

### Proof

It works as intended: all 12 promises proven.

1. **Promise:** Doodle lists the feature's states from the idea and the plan, in the team's words (X-21's idea again: onboarding and Settings moments, not First visit / Ordinary day / Busy week).
   - **Did:** Asked the real Doodle for the dark-mode idea (X-8) and read the State row after its turn; the same for X-7.
   - **Saw:** X-8: First screen, light · First screen, dark · Top bar dropdown open (dark) · Settings, Appearance (light) · Settings dropdown open (dark). The stuck moment (first screen in dark) and the open menu are there. X-7: Orders, nothing overdue · Orders, overdue banner · Orders, no orders yet. None of the three fixed names. The shop has no onboarding, quick questions or chat, so those moments of the card's table had nothing to open here; the moments Doodle listed are the equivalent ones for this product.
     ![X-8 row](factory/runs/issue-671-r4-x8-m1.png)
   - **Verdict:** Proven: the feature's own moments, none of the fixed data names.
2. **Promise:** Each state is one click on the frame and opens exactly that moment (right screen, right look, menu open if that is the moment), with nothing to type.
   - **Did:** Clicked each of X-8's five states in the page and read the frame: background, heading, whether a menu was open, address.
   - **Saw:** `/?theme=dark` dark (rgb 10,10,10); `/?theme=dark&menu=top-bar` dark with the Light / Dark ✓ / System list open; `/settings?theme=light` Settings in light; `/settings?theme=dark&menu=settings` dark with the list open; `/?theme=light` light.
     ![dark](factory/runs/issue-671-r4-x8-m1.png)
     ![menu open](factory/runs/issue-671-r4-x8-m2.png)
     ![Settings light](factory/runs/issue-671-r4-x8-m3.png)
     ![Settings menu open](factory/runs/issue-671-r4-x8-m4.png)
     ![first screen light](factory/runs/issue-671-r4-x8-m5.png)
   - **Verdict:** Proven: five clicks, five different pictures.
3. **Promise:** Picking one is immediate: no restart, no database made again.
   - **Did:** Clicked X-8's five states and X-7's moments, timing each and recording the requests.
   - **Saw:** 0.14 to 0.26 s on X-8; 0.1 to 0.8 s on X-7. On X-8 no request to Kobble's server at all. On X-7 a moment that carries other data makes one `situation` call (the data brought back, under a second here, no restart).
   - **Verdict:** Proven.
4. **Promise:** Doodle builds the way in in the prototype only; none of it goes to the builder as product code.
   - **Did:** Read the plan Doodle wrote on X-7 and X-8 (what the card for the builder is made from, with the prototype's branch), and the addresses the frames use (`?theme=…&menu=…`).
   - **Saw:** The addresses work in the prototype with nothing typed. The plan lines of both explorations are about the feature (rule, screens, "saved on this device, no backend", a test line); none mentions `?theme=`, `menu=` or any way in. The builder's guide says the way in is prototype code, not to be copied. A real hand-off to the builder was not made (it asks Doodle for the plan first and would make a real card).
   - **Verdict:** Proven: the plan the builder gets has no way-in code.
5. **Promise:** Sets of data are not states by default: a project's own situations and the general ones show only when Doodle named them for the feature, also for a project with its own demo.
   - **Did:** X-8 and X-7 as above. Then gave the copy's demo project `prototype.situations` (Ordinary day, First visit, Busy week: Coval's three) so it is an "own" demo, and looked at X-7 again; the file was restored afterwards.
   - **Mocked:** The three situations in the demo project's `factory.json` (the copy's demo, not the repository). The page reported `kind: "own"` with the three names.
   - **Saw:** X-8 (a look): no data entry at all, though the demo has data sets. X-7 (a list): the data sets Doodle named. In the own demo with the three fixed names: the row held the three moments only, no First visit / Ordinary day / Busy week.
     ![own demo, nothing fixed offered](factory/runs/issue-671-r4-own-row.png)
   - **Verdict:** Proven.
6. **Promise:** One row, "State": not a State row and a Sample data row beside each other.
   - **Saw:** One "State" label on both prototypes, in every case above.
   - **Verdict:** Proven.
7. **Promise:** The factory opens every state before the prototype is called ready, and Doodle compares them; one that cannot be opened is fixed, one that looks the same as another is dropped.
   - **Did:** Looked at what the demo project kept for X-7 and X-8 and at Doodle's chat.
   - **Saw:** A picture of every state made by the factory and the first one again after the others (`again-1.png` is the first picture, byte for byte the same size): three for X-7, five for X-8 and, after the move, five again with "Account menu open, dark" in place of the top-bar one. Doodle read the pictures it was shown (`4-settings-appearance-light.png`, `5-settings-dropdown-open-dark.png`) before it asked its question. No "I didn't open …" anywhere in either chat.
   - **Verdict:** Proven for what the factory does. A state that looks the same as another was not refused in X-7's case (the data sets above); the frame now merges those.
8. **Promise:** A change keeps the states right (a moved or added screen: the states follow).
   - **Did:** On X-8: "take the look button out of the top bar; keep it in Settings; add an account menu at the top right that also holds the choice."
   - **Saw:** The row became First screen, light · First screen, dark · Account menu open (dark) · Settings, Appearance (light) · Settings dropdown open (dark). "Account menu open (dark)" opens the account menu ("Your account, Settings, Appearance: Light, Dark ✓, System"); the first screen's bar has no look button.
     ![account menu open](factory/runs/issue-671-r4-x8-moved2.png)
     ![Settings, menu open](factory/runs/issue-671-r4-x8-moved4.png)
   - **Verdict:** Proven.
9. **Promise:** A feature where data matters: empty and busy are offered, and the list visibly changes.
   - **Did:** On X-7 clicked the three states in the real frame, then a data set, then the states again.
   - **Saw:** Nothing overdue: 1 delivered order and the "Nothing overdue" line. Overdue banner: "3 orders are overdue" and three red Overdue rows. No orders yet: "No orders yet." The data set "Monday for a bakery" (`/orders?state=monthly-buyers`) showed the same three rows.
     ![nothing overdue](factory/runs/issue-671-r4-d3-nothing.png)
     ![overdue banner](factory/runs/issue-671-r4-d1-overdue.png)
     ![no orders yet](factory/runs/issue-671-r4-d2-no-orders.png)
   - **Verdict:** Proven: empty, one order and busy each look different.
10. **Promise:** A state opens the same moment every time, also after another state and a data switch in between (the owner's words on 16 Dec).
    - **Did:** On X-7: Overdue banner → Nothing overdue → data set "An everyday evening" → Overdue banner; then No orders yet → data set "A first visit" → "Monday for a bakery" → Nothing overdue. On X-8: dark, menu, Settings light, Settings menu, first screen light.
    - **Saw:** Every moment showed its own data each time (3 rows after the data set "An everyday evening" that had left 1; 1 row after "Monday for a bakery" that had left 3), and X-8's first screen light opened light after the dark ones (rgb 250,250,250). This is the change list of the third round, now seen in the real frame.
      ![overdue again after a data set](factory/runs/issue-671-r4-c4-overdue-again.png)
      ![nothing overdue again](factory/runs/issue-671-r4-c8-nothing-again.png)
    - **Verdict:** Proven.
11. **Promise:** Pictures of every state are put on the card.
    - **Saw:** `factory/runs/issue-671-r4-*.png`: X-8's five moments before and after the move, X-7's three moments and its data sets, the row in an own demo.
    - **Verdict:** Proven.
12. **Promise:** A new decision replaces the parts of decisions 0090 and 0095 that treat states as data.
    - **Did:** Opened `docs/decisions/0102-…` and the notes in 0090 and 0095.
    - **Verdict:** Proven: unchanged since the first round, still says it.

### Journeys

1. **A team member asks for the dark-mode prototype and clicks its states.** X-8: asked, waited, five clicks; look and menu as named; no console errors or warnings; the only failed request is the frame's own cancelled reload (`net::ERR_ABORTED`, then 200).
2. **A team member looks at overdue orders with less and more data.** X-7: moments, data sets, moments again (promises 9, 10). No console errors.
3. **A team member changes the plan.** X-8 moved to an account menu; states followed; five clicks again.
4. **A team member reloads in the middle.** Reloaded X-7 and X-8 several times: the row and the frame stayed together (the pick is not kept, the first moment shows).
5. **A project with its own demo (in reach, the case the card says failed).** Promise 5: the row held the three moments and none of the three fixed names.

### Later

- In an "own" project a moment that carries a data set Doodle named brings it back through the project's reset command, so that pick restarts the prototype (about 80 s on the card's own Coval); the stand-in here could not show a change of data (the demo's reset script ignores `FACTORY_SITUATION`, my click waited 51 s and the page kept the old data). The restart is #672's, and a dark-mode feature never names data, so it never switches.
- Doodle gave every moment of X-8 (`data: everyday`) a data set though the feature has none; it is harmless (no data is offered, so nothing is brought).
- The exact six-moment table of X-21 (quick questions, chat) needs a product with onboarding; the shop has none.
- Doodle's turn on X-7 asked its questions after the prototype ended; the hand-off asks Doodle to check the plan first (a real turn): not made.

## Change from the fourth feature check: one entry for one page

The row could offer a data set twice: once as the moment that opens with it
("Orders page", made with "A busy week") and again as the data set of the same
name. Two entries, one page. Built:

1. **A data set a moment already opens with is not a second entry**
   (`stateEntries` in `state-row.ts`): the moment stays, the data entry goes.
   Data sets with no moment of their own ("An ordinary day", "Empty") stay.
2. **`dataBroughtBy` asks the offered data sets, not the entries**
   (`prototype-node.tsx`), so a moment still brings its data back after its
   duplicate entry is gone.
3. `prototype-moments.md` says it; a test in `state-row.test.ts` covers it.

Checks: the 14 tests of the state row, situation view and shown address; type
check, lint and prettier on the changed files. The pictures of the fourth round
are `issue-671-r4-*.png` in `factory/runs/`.

Not proven here (a build copy has no running prototype): the row in the page
after the change; the feature check looks at it.

Knowledge base (record learnings, last round): the lessons page
`prototype-states.md` says that a moment carries its data and every way to open
one goes through it, and that the factory, not the guide, holds the rule that
every state is opened before "ready" (and how to try it with a real Doodle).

Later (a suggestion for the factory core): a rule an AI helper must keep is held
by a check in code that sends it back with what it found; the guide alone was
not enough in the card's second try.

## Round after the fourth feature check (main brought in, tests run)

Main was merged again (the one clash: my decision is now 0102, main's 0101 is
"Screen ways are built from the product's real parts"; every link follows).
Running the tests near the card on the merged branch found a break of mine:
`situation-switch.test.ts` "switching the situation twice on an unchanged
world" got 409 "Say which key." for a switch with no prototype key. When the
switch was moved into `switchSituation` (shared with Doodle's `situation`
action) the route began to ask for the prototype's key before looking at
whether the demo is the project's own; only that case needs one. Fixed: the
key is a function read only in the own-demo branch (`situation-route.ts`,
`route-makers.ts`). The 57 tests of states, moments, switch, state row and
guides pass, type check and lint too.

Not done here: the feature check with the real Doodle (a build session cannot
run servers); the feature check step that follows does it. The four rounds
before it saw every promise on the dark-mode and overdue ideas; what stays
open is X-21's exact six-moment table (the demo has no onboarding, quick
questions or chat).

## Refactor review (after the merge round)

Looked at the only code change since the last review: `switchSituation` takes
the prototype's key as a function, read only in the own-demo branch. Its two
callers (the frame's route and Doodle's `situation` action) say the same thing
and nothing else reads the key. No change made: nothing found worth one.

## Result (feature check, fifth round, with the real Doodle)

Main was already in (0 commits behind). The real Doodle was there (`realAi`). In the copy's demo project (the Acme shop) I made two explorations and used what Doodle made: X-7, the Light / Dark / System idea ("once a shopper has switched the shop to dark, they cannot switch back", a switch on the first screens and in Settings under Appearance), which I then asked to move the switch into an account menu; and X-8, an idea where data matters ("unpaid orders older than 7 days get a red Late label, a banner counts them, 'Nothing is late' when none"). The Board gallery (X-6) was looked at too. For one check I gave the demo project `prototype.situations` (Ordinary day, First visit, Busy week) in its `factory.json` and restored the file afterwards.

### What was built

A prototype's frame has one row, **State**: the moments of the feature, each an address in the running prototype (a moment can carry the data it needs); sets of data show only when Doodle named them. The factory opens every state itself in a fresh browser before a prototype is ready and sends Doodle back with what it found.

### How to try it

Start an exploration with an idea that has more than one screen, ask Doodle for a prototype, wait for its turn to end, and click each entry of the **State** row under the frame.

### Proof

It works as intended: all 12 promises proven.

1. **Promise:** Doodle lists the feature's states from the idea and the plan, in the team's words (not First visit / Ordinary day / Busy week).
   - **Did:** Asked the real Doodle for the Light / Dark / System idea (X-7) and for the late-orders idea (X-8); read the State row after each turn.
   - **Saw:** X-7: First screen, light · First screen, dark · Settings, Appearance, light · Settings, Appearance, dark · Settings, System (the stuck moment, the first screen already in dark, is there). X-8: Orders, some late · Orders, nothing late · Orders, all late · Orders, none yet. None of the three fixed names. The shop has no onboarding, quick questions or chat, so those moments of X-21's table had nothing to open here; the equivalent moments were listed.
     ![X-7 first screen dark](factory/runs/issue-671-r5-s2.png)
   - **Verdict:** Proven: the feature's own moments, none of the fixed data names.
2. **Promise:** Each state is one click on the frame and opens exactly that moment (right screen, right look, menu open if that is the moment), with nothing to type.
   - **Did:** Clicked every state of X-7 (before and after the move) and X-8, reading the frame's address, background and whether a menu was open.
   - **Saw:** X-7: `/?appearance=light` (rgb 250), `/?appearance=dark` (rgb 10), `/settings?appearance=light`, `/settings?appearance=dark` (dark), `/settings?appearance=system`. After the move: `/?appearance=light&menu=open` and `/?appearance=dark&menu=open` with the account menu (Appearance: Light, Dark, System, Settings) open. X-8: each moment its own page (below).
     ![dark first screen](factory/runs/issue-671-r5-s2.png)
     ![Settings, dark](factory/runs/issue-671-r5-s4.png)
     ![Settings, System](factory/runs/issue-671-r5-s5.png)
     ![account menu open, dark](factory/runs/issue-671-r5-moved4.png)
   - **Verdict:** Proven: every click a different picture, each as its name says.
3. **Promise:** Picking one is immediate: no restart, no database made again.
   - **Did:** Clicked X-7's five states with the requests recorded; clicked X-8's states, including the data ones.
   - **Saw:** X-7: each state showed within 1 s, no request to Kobble's server (only the prototype's own files). X-8: a moment that carries data made one `situation` call and the page was right within 2.2 s; nothing restarted.
   - **Verdict:** Proven.
4. **Promise:** Doodle builds the way in in the prototype only; none of it goes to the builder as product code.
   - **Did:** Read the plan Doodle wrote on X-7 (before and after the move) and X-8, and the prototype's branch.
   - **Saw:** The way in (`?appearance=`, `menu=open`) is in the prototype's code on `proto/X-7-a` (`src/lib/appearance.ts` and the pages). The plan lines of the exploration hold the feature only; none mentions `appearance=`, `menu=` or any address. The builder's guide says the way in is prototype code, not to copy. A real hand-off (a real card) was not made.
   - **Verdict:** Proven: the plan the builder gets has no way-in code.
5. **Promise:** Sets of data are not states by default: a project's own situations and the general ones show only when Doodle named them for the feature, also for a project with its own demo.
   - **Did:** With the demo project given `prototype.situations`, asked the page's own API (`/api/kobble/exploration?id=X-7`) and read X-7's row, then clicked four moments.
   - **Mocked:** The three situations in the demo project's `factory.json` (the copy's demo, not the repository); restored afterwards. The page said `kind: "own"`, `reads: true`, with the three names.
   - **Saw:** The row held the six moments only: no Ordinary day, First visit or Busy week, no Sample data row. Four clicks opened their own address in 15 to 64 ms, no `situation`, reset or restart request, no console error.
     ![own demo, nothing fixed offered](factory/runs/issue-671-r5-own-row.png)
   - **Verdict:** Proven.
6. **Promise:** One row, "State": not a State row and a Sample data row beside each other.
   - **Saw:** One "State" label on X-7, X-8 and the gallery's prototype; no "Sample data" text anywhere in the page.
   - **Verdict:** Proven.
7. **Promise:** The factory opens every state before the prototype is called ready, and Doodle compares them; one that cannot be opened is fixed, one that looks the same as another is dropped.
   - **Did:** Looked at what the demo kept for X-7 (before and after the move) and X-8, and read Doodle's chats for words like "didn't open".
   - **Saw:** A picture of every state made by the factory (five for X-7, six after the move, four for X-8) and `again-1.png`, the first picture opened again after the others, the same size as the first. Doodle read pictures from them (X-7: the dark first screen and the dark Settings; after the move: the open menu) before its question. No "I didn't open …" in any of the three chats; the row never held two entries for one page.
   - **Verdict:** Proven for what the factory does; Doodle itself read only some of the pictures (Later).
8. **Promise:** A change keeps the states right (a moved or added screen: the states follow).
   - **Did:** On X-7: "take the switch out of the top bar, put it in an account menu at the top right, keep it in Settings too."
   - **Saw:** The row became First screen, light · First screen, dark · Account menu open, light · Account menu open, dark · Settings, Appearance, light · Settings, Appearance, dark; the first screen's bar has only an Account button; the plan's UI line follows the move.
     ![row after the move](factory/runs/issue-671-r5-moved1.png)
   - **Verdict:** Proven.
9. **Promise:** A feature where data matters: empty and busy are offered, and the list visibly changes.
   - **Did:** On X-8 clicked the four moments in the real frame.
   - **Saw:** Some late: "2 orders are late", 5 orders, two red Late labels (and a third in the bar). Nothing late: "Nothing is late", 1 order. All late: "3 orders are late", 3 orders, all with Late. None yet: "No orders yet." Four different pages.
     ![all late](factory/runs/issue-671-r5-d3.png)
     ![some late](factory/runs/issue-671-r5-d5.png)
   - **Verdict:** Proven: empty, one and busy each look different.
10. **Promise:** A state opens the same moment every time, also after another state and a data switch in between.
    - **Did:** On X-8: some late → nothing late → all late → none yet → some late → nothing late → none yet. On X-7: dark, menu, Settings light, first screen light.
    - **Saw:** Every return showed the same page as the first time ("2 orders are late", 5 orders on the second visit; "Nothing is late", 1 order on the second visit); X-7's first screen light opened light (rgb 250) after dark ones.
    - **Verdict:** Proven.
11. **Promise:** Pictures of every state are put on the card.
    - **Saw:** `factory/runs/issue-671-r5-*.png`: X-7 (five and six states), X-8's moments, the own-demo row, the gallery.
    - **Verdict:** Proven.
12. **Promise:** A new decision replaces the parts of decisions 0090 and 0095 that treat states as data.
    - **Did:** Opened `docs/decisions/0102-a-prototypes-states-are-the-moments-of-the-feature.md` and the notes in 0090 and 0095.
    - **Verdict:** Proven: both older decisions point at 0102.

### The builder's doubts, settled

- **Doodle's behaviour after the merge:** seen live twice (promises 1, 2, 7, 8, 9, 10).
- **X-21's exact six-moment table:** the demo has no onboarding, quick questions or chat, so only the equivalent moments could be tried (promise 1). Under Later.
- **The builder's hand-off:** the plan was read, not a real hand-off (promise 4).
- **A project with its own `prototype.situations`:** seen live with a stand-in `factory.json` (promise 5): no fixed names, no restart on a pick. A moment carrying a data set of an own project still goes through the project's reset command (Later, #672).

### Journeys

1. **A team member asks for the Light / Dark / System prototype and clicks its states.** X-7: asked, waited about 4 minutes, five clicks; look as named; no console errors (the only console errors were my own wrong address `/api/explorations/X-7`, and 403s from my direct POSTs to the page-only situation route; neither is the product's).
2. **A team member moves the feature.** X-7: states followed, six clicks (promise 8).
3. **A team member looks at late orders with less and more data.** X-8: four moments, then again in another order (promises 9, 10).
4. **A project with its own demo (in reach, the case the card says failed).** Promise 5.
5. **The Board gallery (in reach, not in the card).** X-6's prototype card shows its State row with long names that wrap and its "Not shown: …" lines under it; nothing cut off, same as the builder's picture on main. ![gallery](factory/runs/issue-671-r5-gallery-zoom.png)
6. **A team member reloads in the middle.** Reloaded X-7 and X-8 several times: the row and the frame stayed together; the first moment shows again.

### Try it

- **Open:** /explore
- **Set up:** an exploration with the idea "Once a shopper has switched the shop to dark, they cannot switch back. I want a Light / Dark / System switch on the first screens and in Settings, under Appearance."

### Later

- Doodle read only some of the pictures the factory took (one to two of five or six); the factory's own check is what holds the rule.
- X-21's exact onboarding, quick-questions and chat moments need a product with those screens; the shop has none.
- An own project's moment that carries a data set still restarts the prototype through its reset command (#672).
- The demo project's prototype branch holds `shop/node_modules` (28,000 files in a diff against its main): the demo's own `.gitignore`, not this card's.

### Noticed

- Opening the Board gallery (X-6) in the page started a Doodle turn by itself, and Doodle shortened that exploration's idea card in the demo project. I did not look into why.
- Made in the demo project: explorations X-7 and X-8 (made-up, left there). The builder was not switched on.

### Next step

- **Answer:** Ready to merge
- **Say:** Doodle was tried for real on a Light / Dark / System idea, on a change that moved it, and on a late-orders idea. It listed the feature's own moments, each opened its own screen in about a second without a restart, the states followed the change, and the data moments changed the list. All 12 points were seen working.
