# Kobble's log

[Knowledge base](../index.md) · [How it's built](index.md)

**Type:** Reference · Answers: what does Kobble write down about what it does, where, and how is it read?

Whatever Kobble does by itself can be read afterwards: what, when, for which
project and card, and why.

## Reading it

```sh
software-factory log                              # the last 100 lines
software-factory log --card 1123                  # one card
software-factory log --project shop --since 3h    # one project, the last 3 hours
software-factory log --since 2026-12-27T14:00 --until 2026-12-27T15:00
```

- **Sprocket** reads it too (its `kobble_log` tool), so "Why did Kobble
  restart?" and "What happened to #1123 last night?" are answered with the
  times. The page asks `GET /api/kobble/log`, which keeps to its project's
  lines and Kobble's own.
- **The window and the service** show each line in plain words as it is
  written, so `software-factory server logs` and `journalctl` do too.
- Times are in UTC.

## Where it is

On this computer only, outside git: `logs/` in Kobble's home
(`~/.software-factory/logs/`, or `SOFTWARE_FACTORY_HOME`), one file a day
(`2026-12-27.jsonl`), one line of JSON for each event: `at`, `version`,
`what`, `why`, and where it applies `project`, `card`, `step`, `outcome`,
`exit`, `seen` (the last sign of life of a start that did not say why it
ended), and `run` (which start of Kobble). Nothing of it leaves the computer
by itself.

Days older than 30 go by themselves; a day holds at most 10 MB and all days
together 50 MB. A log that cannot be written (a full disk) is said once on
the error output, and Kobble goes on.

## What is in it

Every kind of event and its words are in
`packages/core/src/log/events.ts`:

- Kobble started, stopped, starting again, crashed, ended without saying why,
  errors it caught and went on from, that the computer was switched off, and
  that its watching process was told to stop;
- updates: found, taken, installed, waiting (and for what), failed;
- a card: a step begun and ended, waiting (also for a Kobble older than the
  project's), paused, picked up again, tried
  again, given up, cut off; held before it was built, being Kobble's to fix or overtaken by a newer
  decision;
- a program or download that hung and was stopped;
- an agent's browser that was restarted: it stopped answering, or had ended;
- an agent's session begun and ended, with its exit code, and the programs it
  left running that were stopped;
- the temporary files a step left, which were removed, with their names;
- an agent session refused on a step that has ended;
- code that changed while a card's checks ran, so they run again;
- merges and releases, with their steps;
- a wait that could no longer read its page or card, and why;
- Run the checks on a card: asked for, ended (and how), and a line a person
  tried themselves;
- a test database started for an agent, removed (and why), or none possible;
- Bolt switched on or off and from where, and a hold;
- an empty exploration removed, and why;
- what was refused, and errors passed over.

## What is never in it

Keys, tokens, passwords, what is in `.env`, words from chats, signals or
interviews, and names of people. The log takes only the fields above, and
each is blanked of what looks like a key or an email address
(`packages/core/src/log/blank.ts`). The line with the network key is shown
only in a window a person looks at, not in a service's log.

## When Kobble ends without a reason

While Kobble runs, a small file in `logs/alive/` says so, and Kobble touches
it every minute: its time is the last sign of life. A start that finds one
whose process is gone notes what can still be known:

- The watching process saw Kobble crash: "ended without saying why", with how
  it ended.
- Otherwise, the computer has started again since the last sign of life: "the
  computer was switched off or restarted".
- Otherwise: "ended without saying why".

When the watching process is itself told to stop, it writes that down too, and
the next start adds it to what is known.

The builder's runs that start left open are closed, "cut off", with when and
why, and the card's page and its History say so. Where Kobble itself is worked
on, an end without a reason comes into Signals too, with what is known; a
switched-off computer does not.

A Kobble ended by force, on a computer that restarted before Kobble ran again,
counts as switched off; so does a computer that crashed.

## Adding to it

- A function that ends, restarts, pauses, stops or cuts off something takes
  the reason as a required argument.
- A new kind of event is a line in `events.ts` and a test in
  `packages/server/test/log-events.test.ts` that makes it happen (the type
  check fails without one).
- Lint in the server and the log: no bare `console`, no empty `catch`, and a
  `.catch` that does nothing writes a line (`passedOver`,
  `packages/server/src/log/passed-over.ts`) or says in a comment why not
  (`kobble/said-or-why` in `eslint.config.mjs`). The places there were before
  the rule are listed in `eslint-suppressions.json`; the list only gets
  shorter (`test/log-checks.test.ts`).

## For agents

| What                             | Where                                 |
| -------------------------------- | ------------------------------------- |
| Writing and reading              | `packages/core/src/log/`              |
| Kobble's own start and end       | `packages/server/src/log/life.ts`     |
| The command and Sprocket's words | `packages/server/src/log/view.ts`     |
| Closing cut-off runs             | `builder/close-cut.ts` in the Factory |
| Tests                            | `packages/server/test/log*.test.ts`   |
