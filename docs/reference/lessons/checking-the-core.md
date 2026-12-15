# Lessons from checking the core

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit running the core's own checks, and what do we keep doing because of them?

- **`npm run verify` here checks almost nothing.** The dashboard's and the
  server's `product.json` name no verify command, so it only runs the
  knowledge base check and says so in two lines; a green verify proves little
  ([run](../../../factory/runs/issue-509-unknown-settings.md)). Keep: run
  each check yourself: `npm run lint`, `typecheck`, `format:check`,
  `deadcode`, `check:borders:server`, `check:borders:dashboard`,
  `check:docs-follow`, and the tests.
- **The whole test run takes longer than ten minutes in an agent's shell**
  and is stopped (exit 143). Keep: run the tests by package
  (`packages/core/test`, `packages/server/test`, `packages/dashboard/test`),
  each in the foreground with a long timeout. The server's 1,000-odd tests
  take a few minutes.
- **A test on the example company can go stale when the example changes.**
  The example's Orders start command changed and the core's test of the
  example kept the old one, failing on main. Keep: a change to
  `examples/acme/` runs the core's tests too.
- **The lint limits count lines, and a card can tip a file over.** A file at
  the limit fails the lint with one added line; the same goes for a
  function's complexity. Keep: when a screen's frame grows, move the part
  into a component of its own instead of adding to it.
- **The tests run TypeScript with its types only stripped.** A class with a
  parameter property (`constructor(readonly folder: string)`) fails with
  `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, in the tests and in the factory
  itself. Keep: declare the field and assign it in the constructor; no
  enums or namespaces either
  ([card 561](../../../factory/runs/issue-561-update-page-and-server.md)).
