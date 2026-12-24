# The skills

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: which skills does a project get, and which are for a person's own coding agent?

The skills are in `packages/skills/skills/`.
Every upgrade puts them in `.claude/skills` and `.agents/skills` of every project (`packages/server/src/install-skills.ts`).

The build line's skills (`plan`, `prototype`, `implement`, `refactor`, `check-feature`, `demo`, `record-learnings`, `resolve-conflicts`, `fix-checks`, `check-main`) are routed by the `factory` skill. In the build line, `implement` ends with `refactor` and `record-learnings` in the same session.
Mimic follows `persona-test`, Doodle follows `explore` and the team's signals follow `understand`.

Three are for a person's own coding agent (Claude Code, Codex) in a chat:

- `use-factory`: work with the factory from the chat: think a change through, try a bug out, write the card and hand it to the builder, read the board, answer a stuck builder.
  It names what is unclear first, and writes the card at once when nothing is, or when each open point has a sensible default (it says which it chose).
  Its rules for a card (the plan is all the builder sees, the owner's own words, order between cards, adding to a card being built) are on a second page beside it.
  It was called `kobble` before; the command it uses is still `software-factory kobble`.
- `try-out`: try a reported bug in the running product, in a copy of it and a real browser, before any card is written.
  It looks around the same feature, finds each cause in the code and reports worst first; the card comes only when the owner wants the fix.
  Sieve follows the same skill and stops before the card.
  It does not replace `check-feature`, which checks a finished card.
- `upgrade-factory`: bring a project to a newer core.
