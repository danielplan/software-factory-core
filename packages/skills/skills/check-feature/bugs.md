# A bug: cause corrected, or covered up?

Read this from [check-feature](SKILL.md) when the card is a bug. Besides the
promises, answer one more question: **does this change correct the cause, or
only cover it up?** Look at the card (what should be true), the proven cause
in the run file, the change (`git diff` against the base branch) and, for a
recurring bug, the earlier fixes the card links.

These are signs of covering up. Each needs a reason, or it counts:

- a special case for the reported example
- a swallowed error
- a retry or a longer wait
- a second way beside the broken one
- wrong data repaired where it is shown
- a loosened test

The number of changed lines is never a rule.

Give it as `cause` in your `finish`:

- `corrected`: the card goes on as usual.
- `covered-up`, with `why` (what covers it up). The first time, finish `back`
  and say what to correct; `done` with it is refused. When it is still
  covered up after that, finish `done`: the card waits in Review.
- `cant-tell`, with `why` (what could not be shown): the card waits in Review.

A fix that needs stored data repaired is never something to do yourself: its
promise stays `not-proven`, with the affected data named.
