# #935 Kobble's upgrade checks first and pushes after

Card: https://github.com/danielplan/software-factory-core/issues/935

## The agreed plan

Kobble's upgrade runs the checks the hook before a push would run, on its commit, before it
connects; the push names that commit as checked, through the same code as a card's push. Checks are
never skipped. A dropped connection is tried again, the push alone; `gitHiccup` learns GitHub's
"closed by remote host", and a hook that only prints those words stays a refusal. The sidebar says
in one line what went wrong, with the full output one press away.

## Plan and checks

- `packages/server/test/self-upgrade-push.test.ts`: a real pre-push hook and a stand-in `ssh` that
  drops the connection: checks run once and before the push, the push alone is tried again, a failed
  check pushes nothing and is named, the hook's mention of a closed connection is a refusal.
- `packages/dashboard/test/home-view.test.ts`: the row's line for each kind of stop.

## Reach

- The push: `packages/server/src/push.ts`, used by card pushes (`branches.ts`), merge on green and
  the upgrade. The retry helper moved to `packages/server/src/code-host-calls.ts`.
- The upgrade's `problem` is read by the sidebar row and the update dialog (also opened from the
  sidebar). Settings › Updates does not show it. A refused merge of the upgrade uses the same shape.

## Done

- Built as planned. The hook is run through a git alias, because `git hook run --to-stdin` needs
  git 2.40 and Apple's git may be 2.39.
- Tried once against real lefthook: a failing `verify` and a failing team job are both named.
  lefthook skips jobs when the push holds no files, as under a real push.
- Looked at on the page with a made-up `/api/updates` answer (`issue-935-sidebar.png`,
  `issue-935-dialog.png`; taken before the line got its capital letter).
- No migration: nothing for a company to do.

## Refactor

Reviewed the diff against the plan and the push's callers: one push for cards, merge on green and
the upgrade; the retry helper and the push are in the core, so no extension is reached into; the
server's blueprint needs no change. No new library. Only a comment rewrapped.

## Later

- `self-upgrade.test.ts` and `self-upgrade-push.test.ts` each set up their own small git project;
  a shared fixture is worth it with a third user.
- A project whose pre-push hook is set in git's config (git 2.54's `hook.<name>.command`), not as
  a hook file, would not be run ahead of the push. The factory's hooks are files.

- A connection that drops after git has started sending may also say "failed to push some refs";
  that one is not tried again by itself.

## Result

Kobble's upgrade now runs the checks of the hook before a push first, then pushes the checked
commit. A dropped connection is tried again by itself, and the sidebar says in one line what
stopped, with the full output in the dialog.

**How to try it:** press Upgrade in the sidebar when a newer Kobble is out. The demo project is
offered no release, so this happens only in a real project.

**How it was checked:** the branch's own upgrade code, real git and real lefthook 2.2.1 on a
made-up project, with an `ssh` stand-in for GitHub. What it produced (stages and stop reasons) was
put into the running page as the answer of `/api/updates`.

### Proof

It works as intended: all 7 promises proven.

1. **Promise:** With checks that take longer than the connection stays open, the upgrade still gets its pull request, and the checks run once.
   - **Did:** Ran the upgrade with 12-second checks against a connection that hangs up after 5 silent seconds, and showed its states in the page. As a control, pushed the old way (checks inside `git push`) over the same connection.
   - **Mocked:** GitHub (the `ssh` stand-in, opening the pull request), `npm install` and the release's own upgrade command.
   - **Saw:** Checks ran once, one push connection, pull request #7; the sidebar says "Its pull request #7 waits to be merged". The old way ended with "Connection to github.com closed by remote host."
     ![pull request waiting](factory/runs/issue-935-opened-sidebar.png)
   - **Verdict:** Proven: the pull request is there and the old way fails on the same connection.
2. **Promise:** The checks run before git connects, then the checked commit is pushed, and the person sees both steps.
   - **Did:** Looked at the sidebar in each stage; counted check runs and push connections.
   - **Saw:** "Committing, then running the checks…", then "Pushing the branch…". The push ran no checks again.
     ![checking](factory/runs/issue-935-stage-check-sidebar.png)
     ![pushing](factory/runs/issue-935-stage-push-sidebar.png)
   - **Verdict:** Proven: two separate steps, one run of the checks.
3. **Promise:** A connection that drops during the push is tried again by itself, the push alone, a few times; cards get this too.
   - **Did:** Dropped the first 2 push connections of an upgrade, then all of them; dropped 2 of a card's push through the same push and retry code.
   - **Mocked:** the dropped connection (the `ssh` stand-in).
   - **Saw:** 2 drops: 3 connections, pull request made, checks once. Always dropping: 4 connections, then "The connection to GitHub dropped, or GitHub did not answer". Card push: 3 connections, pushed, no new checks.
     ![dropped connection](factory/runs/issue-935-drop-dialog.png)
   - **Verdict:** Proven: retried and succeeded, and ends plainly when it cannot.
4. **Promise:** A check that fails: nothing is pushed, and the sidebar names the check. The checks are never skipped.
   - **Did:** Made the product's verify fail; made a commit hook's check fail; then fixed the first and pressed the upgrade again.
   - **Saw:** No branch on the remote, no pull request; "The check server: npm run verify failed" and "The check format failed". The second try ran the checks again before pushing. Try again in the page sends the request.
     ![failed check](factory/runs/issue-935-red-sidebar.png)
     ![commit check](factory/runs/issue-935-commit-dialog.png)
   - **Verdict:** Proven: nothing reached the remote and each check is named.
5. **Promise:** A hook whose own output only mentions a closed connection still counts as a refusal.
   - **Did:** Had a failing check print "Connection to github.com closed by remote host.", for the upgrade and for a card's push with its hooks.
   - **Saw:** The upgrade named the check, with no push and no retry. The card push was refused with "failed to push some refs" and not retried.
   - **Verdict:** Proven: treated as a refusal both times.
6. **Promise:** What went wrong is said in one line, and the full output is one press away.
   - **Did:** Opened the dialog from the sidebar for each stop and pressed "Show the full output".
   - **Saw:** One line each (a check, the connection, a rejected push), then the whole output, readable, without colour codes.
     ![full output](factory/runs/issue-935-red-dialog.png)
     ![rejected push](factory/runs/issue-935-rejected-dialog.png)
   - **Verdict:** Proven.
7. **Promise:** The new words are there in Italian and German, and fit a phone's width.
   - **Did:** Opened the page with an Italian and a German browser, and German at 390 px.
   - **Saw:** The lines and the "full output" link are translated; nothing runs off the dialog. The sidebar row cuts the long connection line after two lines; the dialog has it whole.
     ![Italian](factory/runs/issue-935-drop-it-IT-1280.png)
     ![phone](factory/runs/issue-935-red-de-DE-390.png)
   - **Verdict:** Proven.

### Fixed while checking

All three in `updates/upgrade-problem.ts`, with tests:

- The full output showed the hooks' colour codes as garbage.
- A check that refused the commit read as a row of box characters; it is now named.
- A rejected push read only "To github.com:…"; it now says what was rejected.

### Journeys

1. **An upgrade from start to its pull request, and each way it stops.** Sidebar row, dialog, full
   output, Try again. No console errors.
2. **Settings and the real sidebar, without the stand-in answer** (in reach). Both load as before.

### Later

- A drop that git reports with "failed to push some refs" would not be retried. With real git, a
  stand-in dropping at three points of the push never printed those words.
- The upgrade was not run against real GitHub, or on Windows or macOS.
- The full output opens at its top; the failed check is at the bottom.

### Next step

- **Answer:** Ready to merge
- **Say:** The upgrade was seen working with slow checks, dropped connections and failing checks,
  with a stand-in for GitHub.
