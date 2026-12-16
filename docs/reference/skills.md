# The skills

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: which skills does a project get, and which are for a person's own coding agent?

The skills are in `packages/skills/skills/`.
Every upgrade puts them in `.claude/skills` and `.agents/skills` of every project (`packages/server/src/install-skills.ts`).

The build line's skills (`plan`, `prototype`, `implement`, `refactor`, `check-feature`, `demo`, `record-learnings`, `resolve-conflicts`, `fix-checks`, `check-main`) are routed by the `factory` skill.
Mimic follows `persona-test`, Doodle follows `explore` and the team's signals follow `understand`.

Three are for a person's own coding agent (Claude Code, Codex) in a chat:

- `kobble`: ask the factory for a change.
  It names what is unclear first, and writes the card at once when nothing is, or when each open point has a sensible default (it says which it chose).
- `try-out`: try a reported bug in the running product, in a copy of it and a real browser, before any card is written.
  It looks around the same feature, finds each cause in the code and reports worst first; the card comes only when the owner wants the fix.
  Sieve follows the same skill and stops before the card.
  It does not replace `check-feature`, which checks a finished card.
- `upgrade-factory`: bring a project to a newer core.
