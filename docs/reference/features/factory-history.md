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

Each run shows its attempt number. A retry says why the attempt before it
waited or stopped (`waitedFor`) and what let it go on (`proceededBy`: the owner's
answer, a requested retry, a pause that ended, a tool that works again, or an
automatic retry). Only the reason `owner-decision` is labelled **Waiting for
you**. A reason in the summary opens the matching runs. The answer's text is
never kept in the history.

The same history, as JSON with the same filters, is
`npx software-factory kobble history [--card <n>] [--step <name>] [--reason <code>] [--since <date>] [--until <date>]`,
for the owner's assistant.

Several builders can write the run file at once: each change takes a lock
folder next to it, so no record is lost.

A product using the Other code kit can declare a local HTTP readiness path
in `product.json` as `health`. The launcher waits for that path to answer
before a check continues, including after a scoped restart.
