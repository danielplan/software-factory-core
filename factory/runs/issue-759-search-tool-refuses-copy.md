# A search tool that does not know the copy never stops a build

Card: https://github.com/danielplan/software-factory-core/issues/759

## The agreed plan

- Tell every build: if a code search or index tool does not know your copy or
  refuses it, read and search the files directly and carry on, even if
  instructions call that tool required.
- The build notes that it worked without the tool; this alone is never a
  reason to stop.
- Kobble does not try to add its copies to other people's search tools. Real
  access limits still stop a build as before.
- A test keeps the new rule in the build guide.

## Reach

`packages/skills/skills/factory/session.md`, which every build and feature
check the factory starts reads through `board.md`. The installed copies in
`.claude/skills/` and `.agents/skills/` are written by the upgrade, not here.

## Plan and checks

1. A test in `packages/skills/test/skills.test.ts` for the rule.
2. The rule in `session.md`, and a line in `docs/reference/features/build-copies.md`.

## Refactor review

Reviewed the diff (the guide, its test, the docs line) against the card, and
the rule against `board.md`, `stopping.md` and the check's skill. No change:
the rule is said once, in the guide `board.md` sends sessions to, and links
`stopping.md` for access limits. The test follows the file's other guide tests.
