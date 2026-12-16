# The hub keeps the disk from filling up

Card [#662](https://github.com/danielplan/software-factory-core/issues/662).

## Plan

(The card's agreed plan.)

1. The hub tidies the copies of every project this computer's Kobble knows, also while that project's factory is closed.
2. Before a copy is made or packages are installed, Kobble looks at the free space; below 10 GB it tidies first.
3. Still too little room: the card waits in To do and says why, with how much is free; it starts by itself once there is room; it is not stuck.
4. A prototype that cannot be made for the same reason says the same in its exploration.
5. Not: deleting outside the projects' copies; a page showing the space each project takes.

## Reach

- `prototypes/upkeep.ts` (`tidyCopies`, `CopyUpkeep`): the 10 GB limit and `freeOn` / `gigabytes` moved to `disk-room.ts`; the same upkeep now also runs from the hub, and from the room checks.
- `versionWorkspace` moved from `prototypes/copies.ts` to `prototypes/workspace.ts` (it now tidies through `upkeep.ts`, which imports `copies.ts`: one file each, no cycle). Callers: `mode.ts`, `mode-trial.ts`, `command.ts` (the `software-factory prototype` command), and the explorations extension (`keeping`, `finishing`, `going-back`, `starting-up`, `prototypes`).
- `BuildLine.take` (`builder/build-line.ts`) asks `tools.room` (from `Jobs`, from `connect-work.ts` through `roomFor` in `builder/tidy-copies.ts`) before the card is taken, also for a card already in progress that goes on. Paused with the new reason `disk-full` goes through the existing pause: `Jobs.run` (comment, shared wait), `decide` (`pausedAt`), `build-sign.ts` (the sign), and the page's words for a reason (`factory.pause.reason`, en/it/de, `build-sign.ts` schema, `build-sign-view.ts`), the demo board's words.
- The hub (`app/hub/start.ts`) starts and stops `ProjectsTidying` (`app/hub/tidy-projects.ts`). Every factory (`app/start.ts`) notes its project's folder in `factories.json` (`known-folders.ts`).
- The upgrade's copy (`updates/session-updates.ts`) asks `roomForUpgradeCopy` (`updates/upgrade-room.ts`) first.
- The shape the extensions see (the core's published API) does not change; the server's internals only.

## Decisions

- Where the builder waits: before the card is taken (`take`), so a card in To do stays in To do. The wait is the existing pause (decision of cards 479 and the GitHub limits), with the reason `disk-full` and for every card (the disk is shared), ten minutes at a time. The first note says it all (how much is free, that it carries on by itself); the next looks add nothing to the card (`Paused.quiet`), so ten minutes of waiting is not six comments an hour. A word from the owner after the note makes it say so again.
- What tidies first for a card: the sweep, build copies idle for an hour, and unused prototype copies after an hour (the prototypes' upkeep's own short rule). Not "a day": the disk is short now.
- The prototypes' and the upgrade's copy tidy only prototype copies (core cannot import an extension; the idle build copies' emptying lives in the Factory extension). They name the same limit through `disk-room.ts`.
- The hub does not read a closed project's board, so no card holds a build copy there; only time, unsaved work and running programs count. It does not sweep merged copies (needs the code host). Said in decision 0100.
- "Has its own factory running": the file `factory/settings/running.json` (already kept by every factory) with a process that is alive, so no new lock.
- The list of known projects: `factories.json` in Kobble's home folder, written by every factory as it starts. A project stopped in the hub is tidied by it; one outside the hub, once its factory ran here.
- The "remove after" days are the settings group's (`removeAfterDays`, general on this computer), as the factory reads them.
- No migration: nothing a company writes or runs changes; `factories.json` is made by itself.
- Docs: `decisions/0100`, `features/disk-room.md` (new), `build-copies.md`, `prototypes.md`, `projects.md`, `stuck-and-paused-cards.md`, `factory-folder.md`, the server's `BLUEPRINT.md`.

## Checks

- `disk-room.test.ts`: with room nothing is tidied; too little → tidy, then go on or the free bytes; a failing tidy does not stop; a prototype's copy is not made when short (the words, nothing left behind) and is made with room.
- `disk-wait.test.ts`: a card waits (reason, text, shared, ten minutes, not moved, no comment of its own) when short; is taken with room; the note is said once and again after the owner wrote; `decide` leaves it until the wait ends and does not mark it stuck; with too little room an idle build copy is emptied first and the card then has room; still short: the free bytes, and a copy the factory works in stays.
- `tidy-projects.test.ts`: a closed project's unused finished copy goes and one with an uncommitted file stays; a project with its own factory running is untouched; a noted folder is tidied, a gone one skipped; a build copy idle for a day is emptied; "never remove" keeps copies with room and a nearly full disk takes them; the look is hourly, five-minutely when short.
- `hub-tidying.test.ts`: the hub as it starts tidies a stopped project, leaves the running one to its factory, and the running one's factory notes its folder.
- `upgrade-room.test.ts`: the upgrade's copy waits with the words.
- Types (`tsc`), and the tests near the changes, pass.

## Not seen

- A real disk filling up, and a day of a real factory: the limit is injected in the tests.
- The words on a card and the Factory page on a screen (the sign's wording is covered by `sign-look.test.ts`).

## Later

- A page showing the space each project takes (the card says it can come later).
- The hub could sweep merged copies of a closed project, with the code host of that project.

## Refactor

Reviewed the diff against the card: the room check (`disk-room.ts`), the builder's wait (`disk-pause.ts`, `build-line.ts`, `tidy-copies.ts`), the prototypes' and the upgrade's copies (`workspace.ts`, `upgrade-room.ts`), and the hub's tidying (`tidy-projects.ts`, `known-folders.ts`, `closedProjectUpkeep`).

- Done: the same options for "tidy a project's prototype copies outside a factory" were written in three places (`workspace.ts`, `upgrade-room.ts`, `roomFor`); they are one function now, `tidyUnusedCopies` in `prototypes/upkeep.ts`. `roomFor` takes its five parameters by name, not as a tuple. No behaviour change.
- Left as it is: `disk-pause.ts` and `Paused.quiet` stay small and local; the hub's tidying and the factory's own upkeep share `tidyCopies` already; the two ways to say "not enough room" (a `Refused` for prototypes, an `Error` for the upgrade, a pause for a card) differ in who hears them.
- No defect found against the card. Not seen: a real full disk.
- Checks: `tsc`, eslint, knip, and the 30 tests near the change pass.

## Result (feature check)

### What was built

The hub now tidies the copies of every project this computer knows (its list, and the folders factories noted in `factories.json`), also while a project's factory is closed, and leaves a project with its own factory running to that factory. One place (`disk-room.ts`) says 10 GB is enough room; before a card's copy, a prototype's copy or the upgrade's copy is made, Kobble tidies first when less is free, and when there is still too little the card waits in To do (a pause `disk-full`, not stuck), a prototype says so in its exploration, and the upgrade says so in words.

How to try it: a disk with less than 10 GB free (a small disk image works: `hdiutil create -size 14g -type SPARSE -fs APFS`, fill part of it, move the project's `-factory-copies` or `-prototypes` folder onto it and link it back), then switch Bolt on, or open a prototype.

### Proof

It works as intended: all 9 promises proven.

How the check was made (what is real and what is made up). Nothing a screen shows about a closed project's folders exists, so promises 1 to 4 and 9 are proven on the folders themselves: the real hub (`startHub`, the real clock, the real free space of the disk) was started by a script (`factory/scratch/hub662.ts`) over made-up projects, with copies made old by moving their dates back. The disk that is too full for promises 5 to 8 is a real one: a 14 GB disk image with part of it filled, and a 4.8 GB one; the running demo server (this copy's own) had its `-factory-copies` and `-prototypes` folders put on them, so the real builder and the real prototype maker looked at a real short disk. The 10-minute wait of the builder and its next look (every 5 minutes) were waited out.

1. **Promise:** The hub tidies the copies of a project whose factory is closed: an unused prototype copy goes, one with an unsaved file stays.
   - **Did:** Started the real hub over projects "alpha" and "beta" (both stopped in the hub): alpha has a prototype copy unused for 30 days, beta has one unused for 30 days with an uncommitted file `wip.txt` and one used just now. Listed the copies before the hub's first look and after.
   - **Mocked:** The projects and their copies are made up, and "unused 30 days" is the copies' dates moved back; the hub, the clock and the disk are real. No screen shows it: the folders are what a person would look at.
   - **Saw:** alpha's copy: GONE. beta's copy with the unsaved file: kept, `wip.txt` still there; the copy used just now: kept (`factory/runs/issue-662-hub-roomy.txt`). The idle build copy of alpha had its packages emptied, its code stayed.
   - **Verdict:** Proven: the folders before and after differ as the card says.

2. **Promise:** A project whose own factory is running is not touched by the hub.
   - **Did:** Same run: "epsilon" is on the hub's list, stopped in the hub, with a prototype copy unused for 30 days and the file `factory/settings/running.json` naming a process that is alive.
   - **Mocked:** The running factory is only its file with this script's process (what a factory writes while it runs); a real factory in the same hub ("gamma") tidied its own copy at its own start, so only the made-up one shows the hub leaving it alone.
   - **Saw:** epsilon's copy: kept with its packages (`issue-662-hub-roomy.txt`).
   - **Verdict:** Proven: the unused copy of the project with a running factory is still there after the hub's look, while its neighbour's went.

3. **Promise:** A project outside the hub's list whose factory ran on this computer is tidied without showing in the hub; a folder that is gone is skipped.
   - **Did:** "delta" is only in `factories.json` (not in the hub's list), with a copy unused for 30 days; a second run noted a folder that does not exist, then listed what the hub tidies and what its list shows. The demo server's own `factories.json` (written by its real factories as they started) names the demo projects.
   - **Mocked:** The made-up project, as above.
   - **Saw:** delta's copy: GONE. The noted list holds "here" and "no-such-folder"; the hub tidies only "here"; the hub's list is empty (`issue-662-noted.txt`).
   - **Verdict:** Proven: delta was tidied, the missing folder was skipped, and nothing was added to what the hub shows.

4. **Promise:** A project set to "never remove" keeps its unused prototype copies while the disk has room.
   - **Did:** The same run with the setting "remove after 0 days" (never) on a disk with 41 GB free.
   - **Mocked:** As above.
   - **Saw:** alpha's, delta's and every other unused prototype copy: kept (`issue-662-hub-never.txt`). The packages of alpha's idle build copy were still emptied: that is the build copies' own day-idle rule, independent of this setting (see Later).
   - **Verdict:** Proven: no prototype copy was removed.

5. **Promise:** With free space below the limit and an idle copy, the copy is emptied first and then the card has room.
   - **Did:** On the 14 GB disk image (real free space 8.8 GB), an idle build copy with 2 GB of packages, last used 3 hours ago; ran the builder's own look (`waitForRoom` with the real `roomFor`) before taking a card.
   - **Mocked:** The copy's dates (moved back); the disk and the builder's look are real.
   - **Saw:** "8.8 GB free" before; the look emptied the copy ("Emptied …/build: no card used it lately"), its packages gone, its code kept; the card is taken: there is room (`issue-662-card-waits.txt`, part 3).
   - **Verdict:** Proven: the packages went first and the card was taken.

6. **Promise:** With free space below the limit and nothing to tidy, the card waits in To do and says, in plain words, why and how much is free; it is not marked stuck.
   - **Did:** Put this copy's demo `-factory-copies` folder on the real short disk (8.8 GB free), switched Bolt on in the running Factory page, and opened card #48 in To do. Also read the card's thread, and ran the same look by script with nothing to tidy.
   - **Saw:** The card stayed in To do and was not marked stuck. Its thread holds the builder's note: "Waiting for room on the disk: 8.8 GB is free, and Kobble needs 10.0 GB to make a copy of the code and install its packages. It tidied the copies nobody uses and there is still too little. The factory carries on with this card by itself once there is room, looking again at about 17:26; what is done so far is kept. Nothing to do; emptying the trash or deleting what you no longer need makes room sooner." (written once: the next card got no second note). On Kobble's page that To do card shows "Paused, it carries on by itself" and its Activity "Paused, it carries on by itself": the words with the free space are in the note on the card, not on Kobble's page (see Later). A card in progress that goes on shows "Paused: There is not enough room on the disk. It carries on by itself at about 05:24 PM" in its chip and its panel.
     ![card #48 in To do](factory/runs/issue-662-todo-card-48.png)
     ![a card in progress that waits for room](factory/runs/issue-662-card-in-progress-waits.png)
   - **Mocked:** Card #51 (in progress) was written onto the demo board by a script with the note the real builder had written, as the demo board's other paused cards are; card #48's note is the real builder's.
   - **Verdict:** Proven: the card waited in To do, unstuck, with the reason and the free space written on the card.

7. **Promise:** The card starts by itself once there is room.
   - **Did:** After the pause above, deleted the 2 GB file from the disk (10.8 GB free) and did nothing else; the builder's next look was at 17:31.
   - **Saw:** At 17:31 the builder took #48, #49 and #50 by itself (each got "The builder started on this card." and moved on; the made-up cards then ended in "stuck" because their texts cannot be built, which has nothing to do with the disk).
     ![after the room came back](factory/runs/issue-662-started-by-itself.png)
   - **Verdict:** Proven: without any click the cards were taken as soon as the disk had room and the wait had ended.

8. **Promise:** A prototype that cannot be made for the same reason says the same in its exploration.
   - **Did:** Put the demo's `-prototypes` folder on a 4.8 GB disk image (always short), opened the exploration "Board gallery" and its prototype. Then moved the link to the roomy disk and clicked "Try again".
   - **Saw:** The prototype card shows "Doesn't start: The copy of version A of “X-6” could not be made: there is not enough room on the disk: 4.8 GB is free, and Kobble needs 10.0 GB to make a copy of the code and install its packages. It has tidied the copies nobody uses; more room comes fro…" with Try again and Show more; no copy was left in the folder (only a `a.used` mark). With room, "Try again" made the copy and the message went.
     ![the prototype without room](factory/runs/issue-662-prototype-no-room.png)
   - **Verdict:** Proven: the words are on the prototype in its exploration, and the copy is made once there is room.

9. **Promise:** While the disk is nearly full the hub takes away unused copies after an hour, not after two weeks.
   - **Did:** The same hub run over the 14 GB disk image with 8.8 GB free, copies unused for 3 hours.
   - **Saw:** alpha's, gamma's and delta's copies: GONE; beta's unsaved one and the one used just now: kept; epsilon's (own factory running): kept (`issue-662-hub-low.txt`: "Prototype copies taken away: 1 … (the disk was nearly full)").
   - **Verdict:** Proven: copies only 3 hours old went on the nearly full disk, those with unsaved work or a running factory stayed.

The builder's doubts: the real disk and the clock: used a real short disk, and the hub's first look and the builder's waits really ran (the hub's hourly timer was not waited for, it was shown by its first look); the new pause on a screen: seen, promises 6 and 8; a copy made while the hub tidies the same project: ran one (a new copy with 300 package files made while six old copies of the same project were being removed): the old copies went, the new one was complete, `git worktree list` and `git fsck` clean (`issue-662-race.txt`).

### Journeys

1. **A person wants to know what the factory does when the disk is full.** Steps: Factory page with the demo folder on a short disk, Bolt switched on, card #48. Happened: the card stayed in To do with a pause note; after room it was taken. No console errors; one aborted request to the prototype's own port during navigation (not this card).
   ![the Factory page with Bolt on](factory/runs/issue-662-factory-builder-on.png)
2. **A person wants to open a prototype on a full disk.** Steps: Explorations, "Board gallery", its prototype; then Try again with room. Happened: as in promise 8.
3. **A person wants the screens around it to be as before.** Steps: Home, Factory, System, Settings, Explorations with the demo. Happened: they opened; the System page's red "Shop" part (address 5173 used by another folder) is the machine's, not this card's. In reach, not in the card: the Factory board's other cards and the pause chips of the demo cards (#1 to #5) looked as on main.
4. **A person wants to leave a project to its factory.** Promise 2.

### Fixed while checking

- `docs/reference/features/disk-room.md`: it said the Factory page shows "Paused until 17:45 …"; that line is the builder's health line (read by Sprocket), not a page. Now it says what each screen shows.

### Later

- On Kobble's page a card in To do that waits for room shows only "Paused, it carries on by itself", not why or how much is free (that is in the note on the card). The pause chip and the words ("Paused: There is not enough room on the disk…") exist only for a card in the Building column. The same holds for every pause reason, so it is not this card's; the owner may want the reason shown on a To do card too.
- A project set to never remove still has its idle build copies' packages emptied after a day (the build copies' own rule, as in a running factory); the copies and their code stay.
- The upgrade's copy waits for room too (`upgrade-room.ts`): the real function was run against the real short disk (it says "The copy for the upgrade could not be made: there is not enough room on the disk: 4.8 GB is free …", and goes ahead on the roomy one, `issue-662-upgrade-room.txt`) but the upgrade itself was not clicked: the demo has no newer release.
- The demo server's own hub looks only once an hour, so its tidying of a closed project was shown with a hub of my own (promises 1 to 4, 9).
- A mark `a.used` stays beside a prototype whose copy could not be made; harmless.

### Next step

- **Answer:** Ready to merge
- **Say:** The factory now looks at the disk before it makes a copy and tidies the copies of every project, closed or not. On a real nearly full disk a card waited in To do with its reason and the free space on the card, then started by itself once there was room; a prototype said it could not be made for the same reason. One thing to know: on Kobble's page a waiting card in To do only says "Paused, it carries on by itself"; the full words are on the card itself.

## Learnings

- Written to `docs/reference/lessons/build-copies-and-packages.md` (a room check of a folder not made yet, what a closed factory can tidy, the border between core and extension for the tidying, a wait said once, "never remove" and a nearly full disk). The rules are on `features/disk-room.md` and decision 0100.
- Suggestion for the factory core: none beyond this card (it is the core).
