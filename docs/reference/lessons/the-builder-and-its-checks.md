# Lessons from the builder and its checks

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit in how the builder runs a card and how the checks pass or refuse work, and what do we keep doing because of them?

- **A run that threw was taken again and again.** Coval's card #241 was
  already done; the builder changed nothing, the code host refused a pull
  request with no commits, and the error skipped the end of the run. The
  card stayed In progress, so the board took it again at once: about thirty
  runs in twenty minutes, each stuck at "pull-request: now". In the same
  factory the builder's copy kept Kobble 0.14.2 after main pinned 0.15.9,
  because packages were only installed when missing. Keep: a run always
  ends (a step that throws stops the card), a branch with no change goes to
  Done without a pull request, and a copy's packages follow its lock file
  (`packages/server/src/extensions/factory/builder/jobs.ts`,
  `packages/server/src/extensions/factory/builder/checks.ts`).
- **A recheck with nothing to re-run is not a failure.** A test tool's
  "re-run only what failed" mode (Playwright's `--last-failed`) exits with
  "No tests found" when the saved list of failures is empty, which an earlier
  passing run leaves behind. The round stayed red and cost a fix round. Keep:
  the factory itself runs the product's `verify` in full when a recheck says
  so (`runChecks` in `packages/server/src/extensions/factory/builder/checks.ts`),
  so a kit's `recheck` script stays a plain `--last-failed` call
  ([card 258](../../../runs/issue-258-recheck-with-no-failed-tests.md)). The
  match is on the tool's words: a recheck script that words it differently
  stays red.
- **A reused copy was checked against old or missing built output.** After
  the sync brought in new code, a shared package's build was old (browser
  tests failed on a missing export, about 7 minutes lost), or it did not
  exist at all (a web type check failed, about 18 minutes lost). Keep: the
  sync step runs each product's `prepare` (else a shared package's
  `npm run build`) before the agent works, and the checks run it again only
  when the product's code changed. What it last ran for is kept inside the
  copy's `node_modules`, so installing the packages afresh clears it and the
  command runs again; a stamp kept outside the copy's packages would say
  "built" about a copy that has no build
  (`packages/server/src/extensions/factory/builder/shared-builds.ts`,
  [card 434](../../../runs/issue-434-build-copy-ready-after-sync.md)). The
  stamp covers the product's own code only: a `prepare` that depends on
  another product's code is not rerun when only that code changes (not yet
  handled).
- **A page over its size limit cannot take the new words.** The size check
  (`software-factory check-size`, run on the staged files at commit) lets a
  file already over a limit stay but not grow, and it counts the page's
  words files (`explore.json`), the guides and the skills too. Card 438
  needed a new rule for Doodle, new words for the page and a rule for the
  builder, and each commit was refused until the new part went where there
  was room. Keep: a new guide in a file of its own
  (a guide beside the coach's),
  new words in an area with room (`chat.json`), and a moved part in a
  sibling file linked from its page. Look at the sizes before writing.
- **The push ran the checks again, and the owner's data hid why.** Two cards
  on a company's factory spent 13 to 16 minutes between the checks and
  Review. The factory's own runs show the pull-request step at 8 to 10
  seconds and the run closed in the same moment, so the wait was in the push
  (it is part of the checks step): a pre-push hook that is not the core's own
  verify job (a team's, in `factory/hooks.yml`) ran the checks again, and a
  branch changed after the checks was checked whole. This is the likely
  cause, not a measured one: the company's run file was not available.
  Keep: the push of the commit the checks passed on goes with the hooks
  skipped, and a later commit is checked only for what changed since
  (`pushBranch` in `packages/server/src/extensions/factory/builder/branches.ts`,
  `verifyPushed` in `packages/server/src/verify-command.ts`). A test that
  needs the push hooks to run must first make a commit hook change the work,
  or call `pushBranch` without a checked commit
  ([card 432](../../../runs/issue-432-push-without-rechecking.md)).
- **`check-size` reads the staged files.** Run before `git add`, it checks
  the old files and passes; the commit hook then fails. Keep: `git add -A`,
  then `npx software-factory check-size <staged files>`. In a server test
  the pretend Claude (`packages/server/test/pretend-claude.ts`) fails a run
  once its turns are used up, which is how a test makes a kobold's run fail.
- **A guide or skill page past its size limit may not grow, even by a rule it
  needs.** The check refuses it in the commit, and a first try fails after the
  work is done. Keep: put a new rule of the builder's in its own small file
  next to the guide (`packages/skills/skills/factory/first-look.md`) and link
  it with one short bullet, moving a bullet out in the same commit; check with
  `npx software-factory check-size` before committing.
- **A failure main has too is read by the files it names.** A card's red
  check in files the card did not change is run once on main, and the card
  goes past it when main fails in the same files. The two outputs are
  compared by file names, not lines: lines carry counts and times that differ
  between runs. A name inside the folder the check ran in is given from that
  folder's top (the card's copy and main's copy have different absolute
  paths), and a failure whose lines name no file never goes past. The answer
  is kept per main commit and check in the temporary folder, so a test
  must point `KOBBLE_MAIN_CHECKS` at a folder of its own
  (`scripts/test-setup.mjs` does), and a test repository's commits must differ
  (two made in the same second with the same files have the same hash, and
  share one answer). Keep: the code is in
  `packages/server/src/extensions/factory/builder/main-fails.ts` and
  `main-result.ts`
  ([card 436](../../../runs/issue-436-failures-main-has-too.md)).
- **A claim file needs its holder alive and a way out.** The shared answer is
  claimed with an exclusive file naming the process; a card in the same
  process finds the holder alive and waits, which is right, so the claim is
  always removed in a `finally`, and an empty claim older than 30 seconds
  (the holder stopped between making and writing it) is taken over.
- **Undo a file from the branch's base, never from `main`.** A card's copy
  can be behind the local `main`; `git checkout main -- <file>` then brings
  in other cards' changes and breaks the type check far from the file. Take
  the old version from the commit the branch started at. A file that cannot
  grow (a migrations file at its line limit, a test file over 400 lines)
  gets the new code in a file of its own, and the old helpers move out
  beside it ([card 468](../../../runs/issue-468-each-factory-names-its-design-pages.md)).
- **A change taken back out of main stays merged for git.** Merging its branch
  again brings nothing. Keep: revert the revert or take its files, and check
  whether main's failure has been fixed since
  ([card 893](../../../factory/runs/issue-893-tests-clean-up-temp-again.md)).
