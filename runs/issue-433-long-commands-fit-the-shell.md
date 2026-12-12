# Long commands fit the agents' shell (card #433)

## Request

[Card #433](https://github.com/danielplan/software-factory-core/issues/433),
agreed plan on the card. An agent's test run, verify, knowledge base check or
package build is no longer killed after two minutes (exit 143) and run again
(#411, #423, #430); the prompt names the interpreters the computer really has
(#413).

## Plan and what was built

- **Session environment** (`packages/core/src/agents/warm.ts`): `agentEnv`
  sets `BASH_DEFAULT_TIMEOUT_MS` and `BASH_MAX_TIMEOUT_MS` to `SHELL_LIMIT_MS`
  (ten minutes, exported from the core) next to
  `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS`. Always set, overwriting a value in
  the owner's own environment: the core owns what it writes
  ([decision 0015](../docs/decisions/0015-the-core-overwrites-what-it-owns.md)).
- **Prompt section** (`packages/server/src/extensions/factory/builder/shell-note.ts`,
  used by `turn.ts`): every builder turn's prompt (all steps run through
  `builderTurn`) ends with "Your shell": the limit, to pass a longer
  `timeout` for long checks, to split a long chain of commands, and the
  interpreters found. Not added to the carry-on nudges (same conversation).
- **Interpreter check**: `node`, `python3` and `python` each run with
  `--version` (killed after 5 seconds with SIGKILL, and the answer stops
  waiting after 5 seconds whatever the process does); kept for the factory's
  life (one check per server process). Python missing or a stub says "use
  `node` for small scripts"; only `python` working says to use `python`.
- Decision made on the way, cheap to change: the check is lazy (first builder
  turn), not at server start, so it costs nothing for a factory that never
  builds.
- No migration: the limits are written by the factory at each session start;
  nothing in a company's files changes.
- Docs: `docs/reference/lessons/kobolds.md` (the lesson). The Factory feature
  page is already over its size limit, so it got no new lines.

## Tests

- `packages/core/test/shell-limit.test.ts`: the environment carries the
  limits (and overwrites a smaller one).
- `packages/server/test/shell-note.test.ts`: interpreters found; a stub that
  hangs, and one that cannot start, are missing; checked once; the note's
  words.
- `packages/server/test/builder-shell.test.ts`: every builder turn's prompt has
  the "Your shell" section.

## Refactor review

Reviewed `shell-note.ts`, its one caller (`turn.ts`, the single runner of
every build-line step) and `agentEnv` against the plan. Responsibilities are
clean: the core owns the env and the limit constant, the server owns the
prompt note and the check. Made one small change: `PROGRAMS` and `PROBE_MS`
are no longer exported (nothing outside the file uses them). Nothing else
worth changing: the probe's own timeout and `answersWithin`'s timer look
duplicated on purpose (the first kills the process, the second keeps a
stubborn one from holding the prompt). Re-ran the type check, lint and the two
test files for the change.

Later: the interpreter check could be run at server start if a first-turn
delay of up to 5 seconds ever matters.

## Result

Checked by a second conversation that did not build it. The card has no
screen and no prototype, so it was checked against the card's words, in the
running code rather than the page.

- **What was built:** every Claude Code session the factory starts gets
  `BASH_DEFAULT_TIMEOUT_MS` and `BASH_MAX_TIMEOUT_MS` of 600000
  (`agentEnv`, the one place sessions are spawned in `agents/warm.ts`); each
  builder turn's prompt ends with "Your shell" (`builder/shell-note.ts`,
  added in `turn.ts`).
- **How to try it:** run the three test files
  (`packages/core/test/shell-limit.test.ts`,
  `packages/server/test/shell-note.test.ts`,
  `packages/server/test/builder-shell.test.ts`): all 10 pass. To see a stub
  reported missing for real: put an executable `python3` that runs
  `sleep 60` first on `PATH`, call `interpreterCheck()()` from `shell-note.ts`
  and print `shellNote(...)`. Done here: it answered after 5 seconds with
  only `node` found, and the note said "Python is missing or a stub that does
  not run: use `node` for small scripts."
- **Fits the card:** limit and maximum set next to
  `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS`; the prompt says the limit, to pass
  a longer `timeout`, to split long chains, and names the interpreters; the
  check is once per factory life with a 5-second limit.
- **Not checked live:** that Claude Code itself honours the two variables in
  a real long command (it needs a ten-minute run and the owner's Claude
  session). The owner can try it by giving a builder a check that takes
  over two minutes: it should end, not exit 143.
- **No screenshots:** nothing on the page changed.

### Later

- The first builder turn after a start may wait up to 5 seconds for the
  interpreter check if a stub hangs (already noted in the builder's "Later").

## Record learnings

- The lesson "Long checks were killed after two minutes" is in
  `docs/reference/lessons/kobolds.md`, now linking this run and saying the
  check is made on the first builder turn, not at server start.
- Trap met: the size check (pre-commit) refuses growth of a file already over
  its limit (the Factory feature page, `builder.test.ts`,
  `warm-and-activity.test.ts`) and a line over 300 characters, also in a
  prompt text in code. New tests went into files of their own and the prompt
  note is written one sentence per line.
- Suggestion for the factory core: none beyond this card (it is the core).
