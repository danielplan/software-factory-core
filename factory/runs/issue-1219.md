# One crash of Node in a test file no longer stops Kobble's upgrade

**What is different**

- Kobble's upgrade now runs a failed test file again alone, by the same rule as a card. If it passes, the upgrade goes on and pushes exactly the commit that was checked.
- It still stops when the file fails alone too, when any other check or git hook fails, when more than five files failed, or when the upgrade changed the failed file.
- Kobble's log says which file ran again and whether the upgrade went on ("Upgrade's test run again").
- This also works with plain output (`NO_COLOR`), where the hook runner marks a failed job differently.
- No screen changes, so there is no picture.
- It takes effect once this is released and Kobble runs that release.

**The crash itself: nothing changed**

- The build found no setting that reaches the part of libuv that aborts. I recounted one piece of this: Node keeps its 3 io_uring rings with `UV_USE_IO_URING` unset, `0` or `1`.
- So there was nothing to compare with and without, and no load runs were made.
- The build read ten crash dumps (26 to 28 December): Linux took the changes, then answered one with an error libuv does not expect. Why is not known. The lesson page says so. I did not reread the dumps.

**Tried**

- [x] A demo project set up like Kobble itself (`verify:all` with a tests part and a lint part, the real hook and `software-factory verify`): a test file that called `process.abort()` once ran again alone, and the upgrade would have gone on.

  I ran the check step only, not the push after it. The push and pull request are covered by the next line.

- [x] The same project with the linter failing beside the crash: it stops.
- [x] Whole upgrade with the real hook and git, a crashed test file, and a stand-in for the code host: the pull request opens. It stops when the file fails alone too, when a linter job fails (and is named), with six failed files, and with a file the upgrade changed.

  These are the card's own tests (`packages/server/test/self-upgrade-crash.test.ts`). They kill Node instead of aborting it.

- [x] A card's checks still follow the same rule (its tests pass).
- [ ] A real upgrade of Kobble itself meeting the crash: not possible before a release.

**Not sure about**

- A crashed file's lines are missing from the coverage. If that alone drops coverage below Kobble's limit, the upgrade still stops, as a card does.
- No Backlog card is filed for the test in an upgrade (a card's checks file one). The log line stands in for it.
- `coredumpctl list` shows a few `node` SIGABRT lines from around 13:00 on 28 December and from my trial (two aborts). They are from trying this, not real crashes.

Beside this card: `verify --near` crashes when a branch moves a file; it has its own card (#1233).
