---
name: fix-checks
description: Fix what the factory's checks found red before a pull request, at its cause. Use when the factory's verify run, its reports or the repository's git hooks refused a card's work and list what failed.
---

Before opening or updating a pull request, the factory runs every changed product's verify command itself, and its reports. When some fail, you get what failed, up to three rounds. Once every check passes, the factory commits and pushes through the repository's own git hooks; what they refuse comes to you like a red check, in the same rounds. The pull request is opened once all of it passes. If it is still red after that, nothing is pushed on the card's branch: the work is saved for the next build, and the card waits for the owner with what fails.

- Every red check is yours to fix, also one that already failed before your change: a broken or out-of-date test is fixed like any other code.
- When what fails is in files this card did not change (`git diff --name-only origin/main...HEAD`), the factory has already run that check on main, once for every card built at the same time (cached per main commit).
  A failure main has too in those files is not sent to you: the factory carries the card past it ("Main fails this check too; left for the main card") and files one card, "Main fails <check>", for the owner.
  So what reaches you is this card's, even in a file it did not change: its change can break a test it never touched. Fix it at its cause.
  Bring the newest main in first (`git fetch origin && git merge origin/main`) if you suspect main's own fix is there already; `git log origin/main -- <file>` shows which merge brought a file's last change.
  Never patch a failure that main has too inside this card; it stays for the main card.
- A product checks against the build of a shared package it uses, not its source: when main brought a change to that package in, build the package before you look for a bug.
- A push that did not go through for another reason than the git hooks (the code host refused it, or git gave no reason) is not a red check in the code.
  Run the checks to confirm they pass, change nothing, and say so.
- Your commits go through the repository's git hooks too: never skip them (`--no-verify`, `LEFTHOOK=0`); fix what they refuse.
- Fix the cause. Never loosen a check, skip a test or lower a threshold.
- A test that fails by its time limit (a timeout in a test or its setup) is first a question of load, not a bug or the owner's decision. Run that test alone: when it passes alone, the computer was busy. Bring the latest main in first (another card may already have given the suite a time budget), then give the whole suite, in its config and not one test, a time limit that holds on a busy computer, and write why in the product's lessons. Never loosen an assertion for it, and never ask the owner about a time limit. A test that also fails alone is a real failure: fix its cause.
- A test that fails because a port is taken, or its test data is not what it set up, may meet another working copy testing at the same time.
  Never wait for the port or stop the other copy's programs.
  Each copy has its own place: `FACTORY_PORT` (the first of a hundred ports only it uses) and `FACTORY_COPY_NUMBER`.
  Give the product a `checkEnv` in its `product.json` that turns them into the settings its tests read
  (`{ "E2E_PORT": "{port}", "TEST_DATABASE_NAME": "shop-test-{number}" }`),
  and make tests that set up a database start from an empty one.
- Run the checks that failed again yourself (the factory then runs them all), and finish `done`, saying what you changed.
- Only when a check cannot pass in code (it needs an account, a setting only the owner has, a decision about the product that is theirs): finish `needs_you` and say what is needed. How long the checks may take is not one of these.
