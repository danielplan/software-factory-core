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
