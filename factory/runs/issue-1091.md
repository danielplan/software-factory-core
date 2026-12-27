## A refused commit is now fixed by whoever wrote it

When the git hooks refuse to commit what Bolt or Mimic left, that same session gets the hooks' words and fixes it in its own turn. Before, nobody who could fix it was told, and it came back as red checks at the pull request. A company has nothing to do.

**Why the checks passed and the commit was still refused.** All tests already goes through the hooks. Mimic writes after All tests, so its files met the hooks only when the factory committed them. Sieve suggested adding the hook's checks to the tests step; that would not see files written after it, so the change is in the turn instead.

**What I tried**

- [x] A real agent gets the hooks' words and fixes it
    I ran a demo card with the real AI and a commit hook that refuses a README change without a CHANGELOG line. The factory's commit was refused, Bolt got the message, added `CHANGELOG.md`, and the card reached Review with no red checks.
    To get there the card had to tell Bolt not to run git. Left alone, it commits its own work and meets the hooks itself, so this is the safety net for what a session leaves uncommitted.
- [x] The same for Mimic's turn, with real git hooks and a pretend agent
    Both new tests pass (Build and Mimic). Bolt had seen them go red without the fix; I did not repeat that.
- [x] The How it builds page says it, under Build and under Mimic tries it
    Factory, then How it builds, then press the step and scroll to "What Kobble does".
    ![Build step on How it builds, with the new line last](issue-1091-build-step.png)
    ![Mimic tries it, with the new line last](issue-1091-try-step.png)
- [ ] The very refusal from the report, or from card #357
    I could not tell which hook check it was.

**Two small things I changed**

- The message now asks for `done` "with everything you gave it before". A second `done` replaces the first, so "part of this card is still to do" or Mimic's sentence for you could have been lost.
- The project's conventions page said the pre-commit hook checks only formatting. It now lists all it checks.

**Limits.** The session gets one try. What is still refused is reported by the checks, as before. A turn that ends with a question is left as it is.

## The test setup also changed

Many test files failed at start with "No free copy places", because other cards' test runs held them all. A test file now waits up to five minutes for a place. Main brought the same wait meanwhile, and both are now one. No existing check is looser; one test was added, for giving up when no place comes free.

- [x] Every test file passed, run in batches by Bolt, with lint, types and formatting (before main was brought in)
- [ ] The full run with its coverage limits in one go: left to the factory

## Seen beside this card

- The copy's own Kobble server did not start: it hung while deleting an earlier demo (filed as #1192). I tried the card on a demo project of my own instead.
- The copy lacks `packages/server/.env` and `packages/dashboard/.env`. An example settings file in each product would help.
