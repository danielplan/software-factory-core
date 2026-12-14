# Doodle gets things done in its prototype (card #495)

## Request

[Card #495](https://github.com/danielplan/software-factory-core/issues/495).
Doodle builds a prototype inside its copy without meeting a refusal, finds
another way when something fails instead of asking the team to allow things,
and talks only in the product's words. The first refusal itself (the read-only
`Edit(./**)` rule) was fixed in #494.

## What was built

- **Access** (`explorations/turn-prompt.ts`, `core/src/agents/claude.ts`):
  - Doodle's turn now carries `allow` rules (a new `RunOptions.allow`, kept in
    the warm conversation's key): `Bash(npm|npx|pnpm|yarn|git|node|sed|sh|bash|mkdir|cp|mv|cd *)`
    and `Bash(./*)`, so auto mode never judges a build command. Edit and Write
    already worked in the copies folder (`--add-dir`).
  - The `.env` command rule `Bash(*.env*)` also refused `process.env` and
    `import.meta.env` in any command. It is now five rules that match `.env` after
    nothing, a space, `/`, a quote or `=`: a `.env` file is still refused, a build
    that reads `process.env` is not. (A narrowing of a check the card asked for
    ("keep only what protects the owner: no `.env` files").)
  - `git -C <folder> push` is refused for every agent, as `git push` was
    (`DISALLOWED`), so "no pushing" holds wherever the shell is.
  - Kept: main checkout (`Edit(//<cwd>/**)`, `Bash(*<project>…)`), `.env` files,
    `gh`, `git push`.
- **Test** (`packages/server/test/doodle-builds.test.ts`): evaluates the
  arguments Doodle gets the way Claude Code does (a refusal wins, a command runs
  when each of its parts matches an allowed one, an edit lands inside the
  `--add-dir`). Allowed: an edit in the copy after `cd` into it, `npm --prefix
  <copy>`, `git -C <copy>`, `sed -i` on a copy file, `process.env` in `node -e`.
  Refused: edit in the main checkout (by full path or from a shell in it), `.env`
  read or edit, any command naming the main checkout, `git push` (also with `-C`).
- **A refusal Doodle still meets is Kobble's bug, filed as a signal** (my
  decision, the card left it to the builder): Claude Code's result lists
  `permission_denials`; `resultOf` reads them into `ClaudeResult.refused` (tool and
  path, or the start of the command). `Talk` calls `onRefused`; Explorations files
  each new one through Signals' plug (`explorations/refusals.ts`) as a `bug`,
  source `errors`, once per exploration, tool and path. Nothing is told to the
  team. With Signals not installed none is filed. (Retrospectives' "send to Kobble"
  reads only the builder's runs, so it was not extended to Doodle's.)
- **Guide** (`guides/exploration-prototype.md`): when a tool or command fails,
  find another way inside the prototype and keep going; never ask the team to
  change settings or allow folders, never end with what was not tried; stop only
  when really stuck, one plain line in the product's words and any need in
  everyday words; build reports follow the 40-word chat rule with no file names,
  imports, permissions, sizes or lists of what it will do. The guide went from 480 to
  476 words (a test keeps it at 480 or fewer).
- Docs: `docs/reference/kobolds.md` (what Doodle may do).

## Checked

- Type check, lint on the changed folders, `check:borders:server`, knip (only the
  existing `RunState` finding), and the tests of Doodle, explorations, talks
  and agents (116 pass).
- Not checked here: the card's own check (an exploration in a live factory where
  Doodle builds and meets a broken import); the factory's full verify runs after.

## Company to do

Nothing by hand: the rules and the guide come with the core.

## Refactor review

Reviewed the diff against its callers (`claudeArgs`, `WarmClaude`, `Talk`,
`ExplorationTalks`, Signals' plug). The responsibilities sit where they belong
(rules in core/`rightsFor`, filing in `refusals.ts`, Signals reached only
through its plug); no file is near a size limit (`talk.ts` 381 lines, grew by 9).
One small change: `resultOf`'s helper is named `answerOf`, for what it returns.
Left as it is: the test's small matcher of Claude Code's rules (only that test
needs it); a Bash refusal's command (200 characters at most) goes into a signal
on the team's own board, not the public one.
