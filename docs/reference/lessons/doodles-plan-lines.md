# Lessons from Doodle's plan lines

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit in who a plan line belongs to and what holds a hand-off back, and what do we keep doing because of them?

- **A rule that depends on who decided needs a state, not a convention.** A
  plan line was only agreed or not, with a why. "Left to Doodle by the team"
  and "Doodle thought of it" looked the same, so nine assumptions passed as
  "you decide" and the guide's "never fill a hole yourself" had nothing to
  stand on. Keep: a line has three kinds (agreed, `handedOver`, Doodle's
  idea), core's `isDoodlesIdea` is the one definition (server and page both
  use it), and Doodle sets `youDecide` only on the team's words
  ([decision 0096](../../decisions/0096-doodles-assumptions-hold-the-hand-off.md),
  [card 629](../../../factory/runs/issue-629-doodles-assumptions-hold-hand-off.md)).

- **Hold a hand-off where Doodle reaches it, not in the click.** Hand off is
  already a turn for Doodle, so the Hand off button needed no change; the
  hold is in the two tools that end a plan (`ask` with `ready`, and
  `hand_off`), through `ideasHeldBack` (`card.ts`), which also words what
  Doodle then says. The routes for scripts and the owner's assistant are not
  held. Keep: put the refusal in the tool and its one-sentence message, and
  check a new hold at each tool that can show the summary or hand off.

- **A plan line's new field passes through four places.** The core's line
  schema (strict, so an unknown field fails), the `plan` tool's input and
  its mapping to the line, `lineOf` in `card.ts` (which must carry the field
  over, and drop it once the team agrees), and the card text Doodle reads.
  Missing any one makes the field vanish quietly.

- **Fake stores in tests need every call a rule adds.** The question box's
  tests build `Asking` on a store with only `board`; the new hold also
  reads `card`, so they failed with "card is not a function". Keep: when a
  class reads one more thing from the store, search the tests for its fake.

- **Two tests failed for reasons that were not the change.**
  `explorations.test.ts` ("people agree, choose, add pictures and remove
  their own", `X-7` for `X-6`) fails on main too, and `hand-off-check.test.ts`
  passed alone but could fail while all test files shared one process (it
  waits by polling for Doodle's reply). Keep: run a failing test alone, and on a
  clean tree, before blaming the change.
