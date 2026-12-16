# Lessons on the skills outside the line

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what does a skill assume about the line, and what happens when a person uses it by hand?

- **A skill written for the line assumes the checks step comes next.**
  `resolve-conflicts` asked only for the tests near the settled files, because
  inside the line (`checks()` in `builder/build-line.ts`, the catch-up line
  `catchUpFlow`) every check runs after it. A person's own session, in the
  project folder, has no checks step: a merge settled there reached a pull
  request with only the type check and the docs check run. Keep: a skill that
  leaves checks to the line says what to do when no line follows (here,
  suggest Resolve, or run the product's full checks and say which ran). The
  build line itself was not the gap: conflicts are only settled before its
  checks step ([card 371](../../../factory/runs/issue-371-resolve-by-hand.md)).
- **Read the owner's note before changing code.** The card blamed the build
  line; the owner had already shown from its code that nothing runs after
  the pull-request step, so the fix went into the skill's text and its test,
  not the line.
- **A new skill touches three tests and the size check.** Adding a skill
  (`try-out`, [card 675](../../../factory/runs/issue-675-try-out.md)) means:
  its name in the list in `packages/skills/test/skills.test.ts`, and the
  count of installed folders in `packages/server/test/upgrade.test.ts` (two
  places, two folders per skill: `.claude/skills` and `.agents/skills`). A
  skill's description is one line of its frontmatter, and the size check
  refuses a line over 300 characters, so write the long steps one sentence
  per line and keep the description short. The pages that name the skills
  (`docs/reference/kobolds.md`, the `factory` skill) are already over the size
  limit and may not grow: the list lives in `docs/reference/skills.md`.
- **A skill that the line does not route to is still installed.**
  `installSkills` copies every folder of `packages/skills/skills/` into both
  agent folders at each upgrade, so a skill for a person's own coding agent
  (`use-factory`, `try-out`) needs no migration and no route in the `factory`
  skill; its description is how the agent finds it.
