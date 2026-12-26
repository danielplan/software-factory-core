# The shared memory

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: where is what people like, what is true and what must hold, and how does it reach everybody?

Each project has one memory: small Markdown files in `factory/memory/`, one
subject each, which people and agents read, change and add to. It starts with
`taste/` (how people like things decided), `facts/` (what is true), `rules/`
(what must always hold) and a `README.md` that says what goes where. A new
subject is a new file or folder; Kobble needs no change to find it. The
product's design pages (`design` in `factory.json`) are part of it and stay
where they are.

## Every agent reads it

Every turn of every Claude Code or Codex session in a folder with a memory
gets the rules in full and a list of the other files and design pages with
their first lines, made from the folder each time; a session that cannot open
files (Mimic) gets all of it. A conversation gets it again only once it
changed. It is added in one place (`src/memory/agents.ts`, `block.ts`).

Claude Code's own private memory is off for every session Kobble starts
(`CLAUDE_CODE_DISABLE_AUTO_MEMORY`, `packages/core/src/agents/claude-process.ts`).

## Who writes it

| Who                | What                                                                              |
| ------------------ | --------------------------------------------------------------------------------- |
| Doodle             | what people say while they explore; says so in passing, asks before a rule        |
| Sieve              | what several signals or interviews say about people; how the team wants it sorted |
| Sprocket           | what somebody tells it                                                            |
| Bolt and Try it    | on the card's branch                                                              |
| The Expert's rules | a confirmed house rule is a line of `rules/house-rules.md`                        |
| People             | any file, like any other                                                          |

The guides say this in a line or a short list. An agent that only reads is
allowed to write `factory/memory/` and the design pages, and nothing else in
the project (`writable` in `claude.ts`, held by `write-guard.ts`).

## How it is shared

`src/memory/sync.ts`, every 15 seconds while the factory runs:

- A change holds at once on this computer. A minute after the last one it is
  pushed to the branch `factory/memory`, never to main, with `[skip ci]`.
- Another computer's changes are folded in every two minutes. Changes in
  different places are both kept; in the same place the newer holds, and
  Doodle says so. Without internet it is pushed later.
- A person's change on main counts as the newest. A version the memory had
  before (a card bringing it along) changes nothing.
- A card's branch takes the memory when main is brought in, so it stands in
  the pull request and can be corrected there (`bring.ts`). The memory alone
  never starts the tests again or holds a merge.
- An update of the owner's folder is not stopped by memory files Kobble holds.
- It waits while the folder is on another branch than the one work goes into.

## What stays on this computer

- A file with a name Kobble knows from signals, interviews or personas, an
  email or street address, or a key (`screen.ts`).
- In a public project (or one Kobble cannot tell), every folder but `taste/`
  and `rules/`; and a folder the README marks `Private:`. A line
  `May be shared: facts/` in the README shares it (`sharing.ts`).

Doodle says why in its next turn.

## Private notes from before

Once on each computer an agent reads what Claude Code had noted for the
project and its copies, leaves out notes about a person (`type: user`), what
is out of date or written down already, and carries the rest into the memory
or `docs/reference/lessons/` (`private-notes.ts`, `guides/private-notes.md`).
The notes are not changed. Doodle says once what was carried over.

## Where it shows

The files stand beside Doodle's own in Doodle's panel.

## Checked and not checked

Checked by tests: `memory-sharing.test.ts`, `memory-cards.test.ts`,
`memory-house-rules.test.ts`, `memory-notes.test.ts`,
`upgrade-shared-memory.test.ts`, and in the core `memory-agents.test.ts`,
`memory-start.test.ts`. Not checked: a repository on GitHub with a protected
main; a Codex session writing the memory.
