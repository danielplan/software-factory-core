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
