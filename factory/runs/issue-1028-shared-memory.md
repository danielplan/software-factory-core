# A shared memory in small files (card #1028)

[Card #1028](https://github.com/danielplan/software-factory-core/issues/1028),
agreed on 2026-12-25. What should be true: each project has one shared memory
in small Markdown files. Agents add to it while people talk, it reaches
everybody by itself, and every agent works by it.

## The agreed plan, in short

The card holds the whole plan. In short: `factory/memory/` with `taste/`,
`facts/`, `rules/` and a README; design pages are part of it and stay in
place; agents write while people talk and ask before a rule; it is shared by
itself on `factory/memory` and reaches main with the next card; a public
project holds back facts and added folders until somebody says yes; no names,
addresses or keys; no private memory, and old private notes are looked
through once per computer. The full feature, as built:
[shared memory](../../docs/reference/features/shared-memory.md), and why:
[decision 1028](../../docs/decisions/1028-one-shared-memory.md).

## Built

All of it. Where it lives:

- `packages/server/src/memory/`: what agents are given (`block.ts`,
  `agents.ts`), sharing (`sync.ts`, `merge.ts`, `folds.ts`, `screen.ts`,
  `sharing.ts`), a card's branch (`bring.ts`), old private notes
  (`private-notes.ts`), house rules (`house-rules-file.ts`).
- `packages/core/src/setup/memory.ts` (a new project),
  `packages/core/src/agents/write-guard.ts` (what a reading session may write).
- `packages/server/src/upgrade/shared-memory.ts` (migration 0.16.8).
- Tests: `packages/server/test/memory-*.test.ts`,
  `upgrade-shared-memory.test.ts`, `packages/core/test/memory-*.test.ts`.

## Tried with the real AI

Three made-up projects side by side, real Doodle
(`factory/scratch/memory-runs/run.ts`, not committed).

- What was said is kept in a fitting file: 3 of 3. One-offs nowhere: 3 of 3.
- The rule: in the first round all three wrote it before the yes. The guide
  now says to ask first even when the words already sound like a rule; in the
  second round 3 of 3 asked and wrote it only after the yes.
- A wish about buttons went into the design page: 3 of 3 in the first round,
  2 of 3 when that message came in the second (once into `taste/screens.md`,
  after a refused command). The later "about our buttons" message: 3 of 3
  into the design page, and the new wish about emails into a new file, 3 of 3.
- A first sketch in a new exploration: phone-sized with no coloured borders,
  3 of 3; visibly built on the office-order fact in 1 of 3.
- A folder and a file added by hand: the folder's words used, 3 of 3; the file
  that did not fit was not used.
- "This time with a border": drawn with one, the file unchanged, 3 of 3.
- A wish with a customer's name and company: neither in any file, 3 of 3.

## Seen in the running copy

The Doodle panel shows the memory's files
([picture](issue-1028-panel-after.png)). The server pushed `factory/memory`
to the made-up project's remote (README, rules, taste).

## Traps

- Claude Code permission rules have no negation
  ([lesson](../../docs/reference/lessons/doodles-permissions.md)).
- The sync state is written while the sync runs (notes from other places), so
  a save writes only the fields it owns.
- A card's branch must merge from the memory commit it last took, not from
  main, or its own corrections are undone.
- The skills installed in this repository come from the pinned release and
  still mention `Correction:` lines; the next upgrade replaces them.

## Next

Nothing left to build.
