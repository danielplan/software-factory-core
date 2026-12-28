# Cards tested together

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what happens when several cards wait to be merged at once?

When more than one card waits to be merged, they go as one group: the newest
main, then each card in the line's order, then all tests once. Each says
"Running all tests, together with #12 and #14".

| What happens                               | What follows                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| All tests pass                             | Main moves straight to the tested state, never only part of a group. Every card is Done.          |
| Tests are red                              | The group is dissolved. Each card says "Red together with #12 and #14, now tested alone".         |
| A card clashes with main                   | The others go first. Then it is settled on its own branch, and it lets others go first only once. |
| A card clashes with an earlier one of them | It goes in a later round.                                                                         |
| You press **Stop** on one                  | It is taken out, and the others start again without it.                                           |
| Main moves before they are merged          | They are put together again from the newest main, three times at most, then they wait in Review.  |
| GitHub is not ready to merge them yet      | Each says "Waiting for GitHub", for about two minutes; **Stop** works meanwhile.                  |
| GitHub cannot merge them                   | Each card's run says why, and they go one by one.                                                 |

No agent fixes a group. A card that joins the line meanwhile waits for the next
one, and a **Resolve** never joins. A restart goes on with the same cards, and
each card keeps a run of its own in the history.

GitHub does this only where merge commits are allowed. With only squash or
rebase, or a code host that cannot merge a group, cards merge one by one.

## For agents

| What    | Where (`packages/server/src/extensions/factory/`) |
| ------- | ------------------------------------------------- |
| A group | `builder/merge-group.ts`, `builder/group-copy.ts` |

- On GitHub a group goes onto the last card's branch, and that pull request is
  merged with a merge commit, which marks the others merged too. Without GitHub,
  main is moved to the tested commit (`merge-together.ts`, `local/code-host.ts`
  in `extensions/`).
- After the push GitHub first works out whether the pull request can be merged,
  so it is asked until it has seen the pushed commit and knows. A refusal as
  "not mergeable" without a clash is tried again. A clash or any other refusal
  ends at once, and the branch is put back. Stop and a moved main or branch are
  looked for before each try (`Together.check`).

Tests: `merge-group.test.ts` and `merge-together.test.ts` in `packages/server/test/`.

**Why:** [merging does not hold up the factory](../../../decisions/1053-merging-does-not-hold-up-the-factory.md).
See also [the merge line](merging.md#the-merge-line).
