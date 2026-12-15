# No command starts with a folder change (card #465)

## Request

[Card #465](https://github.com/danielplan/software-factory-core/issues/465):
the auto-mode check could not review a shell command that started with a
folder change (it saw the command without the `cd`, the shell had moved), so
it was blocked. Signals S-0030 and S-0031: Doodle's `cd <product folder> &&
…` commands were refused too (the permissions refuse any Bash naming the
product's main folder).

## First look

The problem is there: no guide said how to read the product without Bash, nor
warned against a leading `cd`; `readyWords` told Doodle "every command from
that folder", which invites one.

## What was built

- `exploration-prototype.md`: read the product's files with Read, Grep and
  Glob (or the same files in the copy); start no command with `cd`, use full
  paths. Kept at 480 words by tightening other lines.
- `building.ts` `readyWords`: "full paths, never starting one with a folder change".
- `factory/session.md` (read by the builder and its feature check): start no
  command with a folder change (installed copies in `.agents/` and `.claude/`
  brought along). Not added to `check-feature/SKILL.md`: the size check keeps
  it from growing, and session.md says it covers the feature check.
- `docs/reference/kobolds.md` follows. Tests in `exploration-guide.test.ts`,
  `product-of-prototype.test.ts`, `skills.test.ts`.

## Decisions

- Permissions and folders unchanged, as the plan says.
- No migration: guides and skills ship with the core and the upgrade
  overwrites them.
- The replay of X-22 needs a real Doodle conversation (a Claude key); not run
  here. The guide text and the prompt are asserted by tests instead.

## Refactor review

Reviewed the diff (three guides' text, `readyWords`, the docs line, the tests)
against the plan and the callers of `readyWords` and `exploration-prototype.md`
(`doodleGuides`, the word-count tests). The change is text only; no code
structure to improve, no library involved. One fix: a stray capital after a
colon in the guide's last paragraph. Checks: the three test files pass again.
