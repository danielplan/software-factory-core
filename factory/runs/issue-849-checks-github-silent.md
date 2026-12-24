# A moment without GitHub in the checks step never pauses the card

Card: https://github.com/danielplan/software-factory-core/issues/849

## The agreed plan

- In the checks step, Kobble asks again a few times, with growing waits, when
  GitHub does not answer: bringing main in, checking the card, pushing.
- Only if GitHub stays silent the card pauses and carries on by itself, as
  before.
- Checks, time limits and real refusals stay as they are.

## Reach

`BuildLine.checks` in `builder/build-line.ts`; `publishBranch` in
`builder/branches.ts` (only the checks step calls it); `codeHostCall` in
`builder/code-host-calls.ts` (also the take and pull request calls, unchanged).

## Plan and checks

1. `packages/server/test/checks-github-silent.test.ts`: one missed answer
   (main branch, claim, push) goes on; silent for good pauses and carries on
   after ten minutes.
2. The calls in the checks step tried again, with no new time limit.
3. `docs/reference/features/github-hiccups.md`.

## Notes

- Merging main in the checks step is local (no download). What asks GitHub
  there is the main branch's name (also inside `at.build()`, through
  `copyMaker`), the claim (`ls-remote`) and the push.
- Only the push is tried again, never `publishBranch`: a second commit pass
  would see the tree unchanged and skip the hooks on work they had changed.
- The restart by hand the card reports was not reproduced: in the test a
  paused card carries on by itself.

## Refactor review

Reviewed the diff against the card and the callers of `publishBranch` and
`codeHostCall`. The retry reuses the build line's own `codeHostCall`, and
`directly` stays the default, as in `claim.ts` and `take-guards.ts`. Only two
comment blocks were reflowed; nothing else to change.
