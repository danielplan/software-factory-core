# Card #371: Merge conflicts settled after the run, without the full checks

Card: https://github.com/danielplan/software-factory-core/issues/371

## Plan (from the card)

The `resolve-conflicts` skill tells a clash inside the factory's line (every
check runs next) from one settled by hand (no checks step follows). By hand it
suggests Resolve; when the person settles it anyway it runs the product's full
checks before the push and says which ran. Inside the line nothing changes.

## Done

- `packages/skills/skills/resolve-conflicts/SKILL.md`: new section "Inside the
  factory's line, or by hand".
- `packages/skills/test/skills.test.ts`: a test that the skill says so.
- No docs change: the skill is the guide, and `features/factory.md` is over its size limit and may not grow.

## Checked

Skills tests, prettier, docs-follow, check-size. The line's code is unchanged
(the checks step already runs every check after the newest main is settled).

## Refactor review

Reviewed the skill's new section and its test against the plan: one section,
no duplicated rule, no code touched, the line's code unchanged. The test checks
four phrases of the skill only, which is as much as a text can be tested. No
change made.

## Later

Nothing found in the build line: the owner's comment says the same.
