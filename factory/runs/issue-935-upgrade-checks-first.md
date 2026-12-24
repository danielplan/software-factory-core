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

## Later

- A connection that drops after git has started sending may also say "failed to push some refs";
  that one is not tried again by itself.
