# #739 Doodle stops on Codex

Card: https://github.com/danielplan/software-factory-core/issues/739

## The agreed plan

With Codex chosen for Doodle, every turn stopped. Send Doodle's limits the way the installed Codex
expects (`permissionProfile`): Doodle reads the project and changes only its prototype folder. Do
not loosen the limits. Then one implement step on Codex, to the end.

## What was found

- The `readOnlyAccess` error is gone since 0.16.1: a restricted turn sends a named permission profile.
- On Codex 0.179.0 Doodle still could not start a thread: `sandbox-exec: execvp() of …/codex failed:
  Operation not permitted`. Codex's sandbox helper starts Codex again inside the profile, which did
  not allow the program's folders.
- The folder of each link on the way to the program is needed (a linked install has two), not only
  the folder of the real file.

## Done

`packages/core/src/agents/codex-limits.ts`: the profile also allows reading Codex's own program
folders, never the home folder or one around it.

## Reach

Every Codex turn that reads and writes one folder: Doodle, and the agent evals. No screen. Claude and
the builder are unchanged.

## Refactor review

Read the diff against the card and the callers of the restricted limits. One change: the rule for
which session gets them had a wrapper in `codex-limits.ts` around a check in `codex-app-server.ts`;
it is now one function in `codex-limits.ts`. Following links by hand stays: `realpath` gives only the
end, and the folder of each link is needed. Type check, lint and the Codex tests pass.

## Result

Checked with real Codex (0.179.0) on throwaway projects, outside the app:

- Doodle's rights (`rightsFor`): a first message and a second one in the same thread answered.
- With the same profile, a shell command read the project and wrote in the edit folder; writing a
  project file was refused.
- A read-only turn answered; a full-access implement turn wrote code and its test passed.
- `node`, `npm` and `git` are refused inside Doodle's limits on this computer (Homebrew).

Not checked: the card's clicks in the app. The copy's server does not reload, and the factory's
restart answered 503 "The requested product is not owned by this check", twice. The screenshot
`issue-739-before.png` shows the new error before the fix.
