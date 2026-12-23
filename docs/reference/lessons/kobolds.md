# Lessons from the kobolds

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit with Kobble's kobolds, and what do we keep doing because of them?

- **Sprocket first called the other kobolds directly.** Its tools named
  Doodle's, Mimic's and the builder's code, so removing an extension left
  Sprocket offering what was not there, and every new extension meant
  changing Sprocket. Keep: each extension plugs its hand-offs into Sprocket,
  which hears only what is installed
  ([decision 0010](../../decisions/0010-sprocket-is-the-guide.md),
  [decision 0011](../../decisions/0011-extensions-plug-in.md)).
- **A reply job without a session id looped.** The builder's reply on a card
  ran as a warm conversation without a conversation id; it failed, and was
  started again on every reading of the board. Keep: a warm conversation
  always has a session id, and a job that fails is said once on the card,
  never tried again on every reading. (The in-card reply was later replaced
  by Ask Sprocket.)
- **Agents kept working after their step ended.** Builders started long
  test runs in the background and waited with `sleep` or polling loops,
  which were refused; when the run ended, Claude Code woke the
  conversation again, after the factory had taken the step's answer. The
  agent then changed the copy while the checks or the next card already
  worked in it, and nothing recorded it (core issues #253, #256, #302,
  #308, #310). Keep: the factory's Claude Code runs with background tasks
  off (`CLAUDE_CODE_DISABLE_BACKGROUND_TASKS`), so every command ends inside
  its turn, and a conversation that starts a turn nobody asked for is
  closed. With them off, the feature check could no longer keep its copy's
  server running, and never saw its change on screen (#394, #400): the
  factory starts the copy's products with a screen for that step, on the
  copy's own ports, and stops them after (`builder/copy-servers.ts`); the
  step's prompt and skill name the browser tools that take a screenshot.
- **Long checks were killed after two minutes.** Claude Code's shell stops
  a command after two minutes by default (exit 143), and with background
  tasks off the agent could not move a test run, a verify, the knowledge
  base check or a package build out of the way: it ran them again and lost
  its turn (core issues #411, #423, #430). On Windows `python3` was a stub
  that waited instead of failing (#413). Keep: the factory's Claude Code runs
  with a ten-minute shell limit, by default and at most
  (`BASH_DEFAULT_TIMEOUT_MS`, `BASH_MAX_TIMEOUT_MS`, `SHELL_LIMIT_MS` in
  `agents/claude-process.ts`), and each builder turn's prompt ends with a "Your shell"
  section (`builder/shell-note.ts`): the limit, to pass a longer `timeout`
  for a long check and to split a long chain of commands, and which of
  `node`, `python3` and `python` really answer `--version` within five
  seconds (checked once, on the first builder turn after the factory starts;
  a stub that waits counts as missing, then it says to use `node` for small
  scripts). Built in
  [card 433](../../../runs/issue-433-long-commands-fit-the-shell.md).
- **Sessions refused what their guides asked for.** Claude Code's auto
  mode judged a commit of a new test "undermining oversight", and refused a
  card read chained to reading a skill page; the feature check probed the
  factory's settings and ports to find servers and was refused (core issues
  #273, #348, #381). Keep: what the build line expects is allowed outright
  (`git add`, `git commit`, `card show`, `card list`; `ALLOWED` in
  `packages/core/src/agents/claude.ts`), the feature check's prompt lists
  its copy's products with their commands and addresses
  (`builder/copy-products.ts`), and what a session can do is in the
  factory skill's `session.md`. A check whose command is missing (exit 127) installs the copy's packages afresh and runs once more (#353).
- **Sieve looked stuck.** The page showed Sieve "Sorting 2 new signals"
  for as long as new signals waited, though nothing sorted them then: a
  person did (Fix, Explore, Dismiss). Since decision 0052 Sieve goes through
  them when asked, and is shown at work only while that run goes on. Meanwhile one-off runs (Bolt's
  quick look before Fix, the spec writer, the Expert, a test's day) kept
  their Claude Code open for 15 minutes waiting for a turn that never
  comes. Keep: a kobold is shown at work only while something of its own
  runs, and what waits for a person is said as waiting; a one-off run says
  `once`, so its Claude Code closes when it answers, and stopping the
  factory (Ctrl+C, closing its window) stops every Claude Code it started.
- **The builder rebuilt screens the team had already agreed.** A prototype
  never marked agreed, or agreed while the hand-off was already writing the
  card, reached the builder as "not the reference", and it wrote the
  screens anew. Keep: the hand-off refuses a prototype nobody agreed on,
  reads the board again before the card is made, and the builder starts
  from the prototype's code
  ([decision 0003](../../decisions/0003-build-from-the-agreed-prototype.md)).
- **Unfinished work was pushed.** At its session limit the builder stopped
  with a draft pull request, and its commits skipped the git hooks. Keep:
  only work whose checks pass is pushed on the branch, through the hooks;
  unfinished work is saved beside it
  ([decision 0007](../../decisions/0007-push-only-passing-work.md)), and a
  card out of sessions gets **Continue**, not a failure
  ([decision 0008](../../decisions/0008-out-of-sessions-is-not-a-failure.md)).
- **A board laid out as a pipeline hid the thinking.** Things followed one
  another in a set order, with many notes, and the board read as a form
  more than a picture of the idea. Keep: a whiteboard with one living
  picture, changed in place, and Doodle thinks before it draws
  ([decision 0005](../../decisions/0005-whiteboard-not-pipeline.md)).
- **A planning stage made a second place to think.** The factory had a
  Planning stage and a planner kobold, so an idea thought through in an
  exploration was planned again on its card. Keep: thinking happens in explorations; a card in To do is the
  go-ahead ([decision 0002](../../decisions/0002-no-planning-stage.md)).
- **A short GitHub outage ended runs and finished work.** A TLS handshake
  timeout while taking a card stopped three runs milliseconds after they
  started, and a server error when the pull request was created sent a
  built, checked card back through every check. Keep: every call of the take
  step and of opening the pull request goes through one helper that asks a
  few times and then pauses the card, a pause at the pull request keeps the
  checked commit so the next job only opens it, and a limit is counted on
  the clock from the call, never from the timer's start
  (`packages/server/src/extensions/factory/builder/code-host-calls.ts`,
  `packages/server/src/time-limit.ts`; [card 431](../../../runs/issue-431-a-passing-github-error-no-longer-ends-a-run.md),
  [when GitHub hiccups](../features/github-hiccups.md)). That a stale timer
  caused the instant timeouts is a guess: they were not reproduced. Two
  traps in the tests: a test that pauses a card must give the jobs a
  `wait` that returns at once, or it really waits a minute; and a clock that
  stands still gives two runs of a card the same start, so the second
  replaces the first in `build-runs.json` (a run is kept by card and start).
