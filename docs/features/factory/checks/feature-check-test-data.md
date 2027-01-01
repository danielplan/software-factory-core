# The test data Mimic starts from

[Knowledge base](../../../index.md) · [Features](../../index.md) · [Mimic's copy](feature-check-copy.md)

**Type:** Reference · Answers: how does a check get a starting state, and what may it run to make it?

A product may name a throwaway test project (`testProject` in its
`product.json`), so that no check leaves something untried for want of a
starting state. For each check, and for Run the checks:

- The factory makes a folder beside the card's copy
  (`<copy>-demo-<name>`) and removes it, with what was made beside it, when the
  turn ends.
- Mimic makes the state the card needs there with `set_up_test_data`. It takes
  one of the product's setup commands and its arguments. The factory runs it in
  that folder, without a shell. A file outside the copy and the test project is
  refused, and a command is given up after five minutes.
- The card's page says in one line what the check started from, and what stood
  in for the real thing.

The tool is there because no permission rule can allow this: Claude Code cannot
check `env -C`, and `cd` leaves its folder. Its judge refused such commands now
and then.

Kobble's server names its demo project, with the card commands. Work on the
real GitHub is tried only in the project set up for trying. When it is not set
up, the card's page says so and where to set it up, and a card that changes
what only GitHub can show, such as merging, waits in Review.

## For agents

The code is in
`packages/server/src/extensions/factory/builder/test-project.ts`.

`testProject` in `product.json` is optional, so nothing is migrated:

- `name`: the folder's last part, `check` when not given.
- `make`: a command run in the product's folder that makes the project, told
  where in `FACTORY_TEST_PROJECT`. Left out when the product's start makes it.
- `about`: how a state is made there.
- `commands`: the setup commands, each plain words such as `npm run seed`.
