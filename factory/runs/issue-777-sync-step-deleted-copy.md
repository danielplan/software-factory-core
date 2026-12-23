# #777 The sync step fails on a deleted build copy

Card: https://github.com/danielplan/software-factory-core/issues/777

## Plan and checks

- A deleted build copy is forgotten and made again by itself.
  Check: `packages/core/test/agents-and-copies.test.ts`, the remade-copy test.
- When borrowed packages cannot be put in place, install them the normal way.
  Check: `packages/server/test/install-clone.test.ts`.
- Keep the existing fixes (linked `node_modules`, one install at a time per copy).
  Check: their existing tests.

## Reach

- `Workspace.ensure()` makes every copy the factory works in (plans, builds).
- `bringFromDonor` is only used by `installIfStale`.
