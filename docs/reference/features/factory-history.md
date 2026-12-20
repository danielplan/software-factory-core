# Factory readiness and run history

[Knowledge base](../../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does the Factory prepare, and how can I see why it stopped?

## Tools and operational issues

The Factory prepares the build copy before it starts a builder or checker
turn. When the main project is registered with Gortex, the Factory registers
and verifies the exact worktree it assigns. A host that requires Gortex can
also set `FACTORY_GORTEX=1` when it starts Kobble. The builder receives the
worktree's repository identifier and a path-scoped query it can use to recover
from a scoping mistake.

**Stuck** shows questions whose answers change the agreed outcome or require
authority only the owner can provide. **Factory issues** shows setup and
verification problems and interrupted implementation attempts. The card
keeps its work and incomplete checks.

In **How it builds → History**, filter up to 30 days of local runs by card,
step, date, and failure reason. The summary counts both attempts and distinct
cards. A retry links to the previous attempt and shows which steps recovered.
With the local owner token, the same records are available through the project-scoped
`GET /api/kobble/factory/history` endpoint with `card`, `step`, `reason`,
`since`, `until` (exclusive), `limit`, and `offset` query parameters.

A product using the Other code kit can declare a local HTTP readiness path
in `product.json` as `health`. The launcher waits for that path to answer
before a check continues, including after a scoped restart.
