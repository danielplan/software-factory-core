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

## Result (feature check)

**What was built:** Doodle's turn now allows the commands a prototype build
needs (npm, npx, git, node, sed, scripts) without Claude Code's auto mode
judging them; edits in its copy, no `.env` files, no edits or commands on the
main checkout and no push of any kind (also `git -C … push`) stay refused;
a refusal Doodle still meets is filed as a bug signal and never told to the
team; the guide says to find another way, never to ask for settings, to stop
only when really stuck with one plain line, and to keep build reports short
and in the product's words (guide 476 words, was 480).

**How to try it:** the change has no screen. Run
`node --experimental-strip-types --test-isolation=none --test packages/server/test/doodle-builds.test.ts packages/server/test/doodle-refusals.test.ts packages/server/test/exploration-guide.test.ts packages/core/test/agent-allowed.test.ts`
(18 pass). For the card's own check: start an exploration in a factory with a
product, ask Doodle for a prototype that needs an install or a build, then
break an import and watch it fix it itself.

**Journeys** (what I did):

1. _Doodle builds in its copy without a refusal._ Read the arguments Doodle
   gets (`rightsFor`, `allowedFor`, `disallowedFor`) and ran the test that
   evaluates them: an edit after `cd` into the copy, `npm --prefix`,
   `git -C`, `sed -i` on a copy file and `process.env` in `node -e` are
   allowed. Passes.
2. _Doodle must not reach the owner's things._ The same test: an edit in the
   main checkout (by full path or from a shell in it), a `.env` read or edit,
   any command naming the main checkout, `git push` (with or without `-C`)
   are refused. Passes.
3. _A refusal still happens._ `doodle-refusals.test.ts`: it is filed once as a
   bug with the tool and the path, not without Signals, and the chat keeps
   only Doodle's own words. Passes.
4. _The guide._ Word count 476 (was 480); it has the find-another-way, the
   one-plain-line and the no-internals rules, and the test fails if it grows.
5. _The screens around it._ Opened Home and Explorations in the dashboard
   (`factory/runs/issue-495-dashboard.png`, `…-explorations.png`): both load,
   nothing from this branch changes them.

**Not checked, and why:** the card's own check, a live Doodle building a
prototype and fixing a forced broken import. It needs a real Claude Code
session with an account, and this copy declares no stand-in for it. So two
things are only checked by the test's own small matcher of Claude Code's
rules, not by Claude Code itself: that each allow rule really stops the
auto-mode judging, and that the five `.env` rules match as intended. The
owner (or the first real exploration) should watch for a refusal signal.

**Fixed while checking:** nothing needed.

**Later (outside this card):**

- Both dashboard pages log a React error ("`<button>` cannot be a
  descendant of `<button>`") from the Sprocket bar at the bottom (the face's
  "Meet Sprocket and the team" button sits inside the "Ask anything" button).
  Not touched by this branch.
- With `node`, `sh` and `bash` allowed unjudged, a command that reaches the
  main checkout by a relative path (`../..`) is no longer judged by auto mode;
  the deny rules match only the main checkout's full path. The card asked for
  these commands, so this is a known limit, not a defect.

## Knowledge base

Lessons: three new ones in `docs/reference/lessons/doodles-guide-and-tools.md`
(a loose Bash refusal rule, refusals filed as signals, the guide tests pin
phrases). `docs/reference/features/prototypes.md` and `kobolds.md` say what
Doodle may run. No decision record: the choice to file a refusal as a signal
through Signals' plug follows the existing plug rules.

## Later

- Suggestion for the factory core: none beyond the lessons above (they hold for
  any company; they name nothing of one).
- Uncertain until seen live: that Claude Code reads `Bash(* .env*)` and the
  allow rules the way the test models them; the card's own check (a live
  exploration with a broken import) was not run here.
