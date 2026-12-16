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
