# What a factory agent may run

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md) · [Factory](index.md)

**Type:** Reference · Answers: what may an unwatched agent do without being refused, what stays refused, and how does it get a test database?

Every Claude Code session of the factory runs in auto mode: a judge reads each
command that no rule settles.

## Its own folder

Bolt, Mimic and Doodle each work in a folder of their own (the card's copy, or
the prototype's copies). Kobble tells auto mode which folder that is, that the
programs the agent started are its own, and where the factory's restart call
is (`autoMode.environment` and `autoMode.allow` in `--settings`, beside the
built-in rules). So writing a script, chaining commands, listing packages,
running and committing a test, restarting a product and stopping a demo it
started go through.

Where the computer can hold a shell's limits (Linux with bubblewrap), Doodle's
shell is its own: nothing there is refused by its form, a pause included, and
the limits hold what must not happen
([decision 1198](../../../decisions/1198-doodle-works-in-its-copy-like-any-coding-agent.md)).
The rest of this page is for the other agents, and for Doodle elsewhere.

## What stays refused

The agent's instructions name each with what to do instead
(`packages/core/src/agents/own-folder.ts`): pushing and `gh`, `.env` files and
the keys set up for trying, folders outside its own, stopping programs it did
not start, and these two, which a hook judges before the command runs
(`command-guard.ts`, `command-rules.ts`):

- **Pauses over 10 seconds**, also when a loop or a chain adds up to more, or
  when how long cannot be told (a `while` loop). Short ones run.
- **Starting, stopping or removing database containers** (`docker` and
  `podman`, also `npm run db:start`).

The hook reads what agents write; it is not a wall against a command made to
get round it (a script file that sleeps, say).

## Test databases

In Build and Mimic's try, the agent has a `test_database` tool. Kobble reads
the kind and the image from the compose files of the copy and its products
(official PostgreSQL, MySQL, MariaDB and MongoDB images only) and never
guesses. It starts the container with Docker, reachable on this computer only,
marks it with the label `kobble.test-database`, and removes it when the step
ends, however it ends. What a crash left is removed when a factory next
starts, if the Kobble that started it no longer runs. Only marked containers
are ever removed.

When none can be started (no Docker, the kind cannot be told, it does not
answer), the agent tests another way and Kobble puts a line on the card's
page: the database part was not tested. A later step that gets one takes the
line off. Codex sessions get the tool too, without the hook.

## For agents

| What                 | Where                                                  |
| -------------------- | ------------------------------------------------------ |
| Settings and rules   | `packages/core/src/agents/`                            |
| The databases        | `builder/test-database.ts`, `builder/database-kind.ts` |
| The line on the page | `builder/page-file.ts`                                 |
| Refusals not filed   | `extensions/explorations/refusals.ts`                  |
