# Run #693: git or Claude Code cannot be run, or the branch is open by hand

Card: https://github.com/danielplan/software-factory-core/issues/693

## Agreed plan

- Before taking a card and before each step, check that git and the agent's
  command run. If not, the card waits, keeps its work, says what to do and
  carries on by itself.
- Also look for Claude Code in its usual install folder.
- A branch found open at sync puts the card in Backlog, saying where it is
  and how to free it.

## Plan and checks

- `tools-wait.test.ts` (server): missing agent command before taking; git
  failing during Implement; branch opened between Take and Sync.
- `claude-command.test.ts` (core): PATH, usual folders, CLAUDE_PATH, the
  program's own words.

## Built

- `core/src/agents/claude-command.ts`, `Claude.problem()` (Claude Code, Codex,
  the chosen-model wrapper).
- `server/.../builder/tools-pause.ts`, pause reason `tool-missing` (words in
  en, de, it), a made-up paused card on the stand-in board.
- Sync with main leaves a branch opened by hand, as Take does.
- The Stuck box of a card open by hand says how to free it; stand-in card #912
  shows it, #6 shows a card waiting for git (both were "the build is wrong" /
  not seen in an earlier attempt). The Stuck box is read only while the builder
  or the coach is on.

## Reach

- Every Claude Code start (builder, coaches, Settings' sign-in look, the Linux
  service's needs check) uses the same command lookup.
- The new pause reason: the card's sign, the Factory page's pause words, run
  history ("transient"), the stand-in board.
- The Board gallery is the exploration whiteboard's cards: not touched.

## Not tried

- A real unaccepted Apple licence, macOS and Windows: git was made to fail
  with a shim in a test.
- A real computer without Claude Code, and Codex missing: a pretend agent.

## Refactor review

Reviewed the diff and its callers. Fixed, test first: a wait could stay silent
when what was missing changed back to an earlier one; the command lookup read
`CLAUDE_PATH` from the process, not the environment it was given. No other
change worth making; `jobs.ts` is close to its line limit.

## Later

- The demo board is seeded once; a copy made before a new made-up card does
  not show it until the seed script is run again.
