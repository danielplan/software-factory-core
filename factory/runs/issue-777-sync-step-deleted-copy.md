# #777 The sync step fails on a deleted build copy

Card: https://github.com/danielplan/software-factory-core/issues/777

## Plan and checks

- A deleted build copy is forgotten and made again by itself.
  Check: `packages/core/test/copy-remade.test.ts`, and the deleted-folder test
  in `packages/server/test/one-card-one-owner.test.ts`.
- When borrowed packages cannot be put in place, install them the normal way.
  Check: `packages/server/test/install-clone.test.ts`.
- Keep the existing fixes (linked `node_modules`, one install at a time per copy).
  Check: their existing tests.

## Reach

- `Workspace.ensure()` makes every copy the factory works in (plans, builds).
- `bringFromProject` is only used by `installIfStale`.
- Main now gives each card its own folder (decision 0108). A deleted older
  `build` folder still held the card's branch: fixed in `free-branch.ts`.

## Refactor review

Read the diff with its callers (`Workspace.prepareSharedBranch`,
`heldElsewhere`, `installIfStale`). No code change: each fix sits where the
copy, the branch or the packages are already handled.

## Later

- A person's own deleted folder that git still lists on a card's branch still
  stops that card until `git worktree prune`.
