# Rolling out

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what happens to a release after it is shipped?

## What it does

What happens to a version once [Shipping](releases.md) made it.

- **Rolling out is GitHub's.** Workflows that run on the release or its tag
  are found by themselves, with no setup, and each shows as a step under its
  own name, read from GitHub every time (every ten seconds while one runs).
  A step is done only when GitHub says it succeeded. A failed one leaves the
  version released and the box says it is not on the server, with the last
  lines of the failed job, a link, and **Run again** where the sign-in may
  re-run it. A project without such a workflow has no such step. Kobble gets
  no server access or keys.
- **The project's own hook:** a `factory.json` that declares `release.after`
  has it run once the release is made, in a clean copy of the code at the
  release's tag (`<project>-factory-copies/release`, removed afterwards),
  told `FACTORY_VERSION`, `FACTORY_TAG` and `FACTORY_PROJECT`. Kobble's own
  hook refuses a tag whose `CORE_VERSION` is not `FACTORY_VERSION`. It is one
  more step, failed with its last lines and **Run again**
  ([decision 0061](../../decisions/0061-a-project-hooks-into-its-releases.md)).
  Kobble's own factory publishes the core's package with it.
