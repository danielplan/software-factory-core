# A copy's own settings

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The builder's checks](factory-checks.md)

**Type:** Reference · Answers: which settings does the builder's session in a working copy have, where does a copy's settings file come from, and what is the builder told when a product has none?

A working copy never gets the owner's settings files
([decision 0015](../../decisions/0015-the-core-overwrites-what-it-owns.md)).
It makes its own, and the builder's session gets what a script it runs needs.

- **A copy's settings file comes from an example the project keeps:**
  `.env.example`, `.env.sample` or `.env.template` (also `.env.test.example`
  and the like). Setup and every upgrade write it the same way in every
  factory (`exampleOf` in `packages/core/src/copies/settings-files.ts`, used
  by `Workspace`).
- **The session gets each product's copy settings.** A product's `copyEnv`
  (its database name, its data folder, its own ports) and its
  [extra ports](copy-start.md) are filled in for the copy and given to the builder's session, so a script it runs (a seed script, a
  migration) reaches the copy's own database and never the owner's. The test
  settings (`checkEnv`) and the copy's place (`FACTORY_COPY`, `FACTORY_PORT`)
  win when a key is in both (`builderEnvOf` in
  `packages/server/src/extensions/factory/builder/copy-settings.ts`).
- **A file the copy lacks is named.** When a product ignores its `.env` in git
  and keeps no example, the builder's prompt lists the file, says the owner's
  is never brought and asks the builder to note, under **Noticed**, that the
  team should add an example (`withMissingSettings`; a copy made from an example always has the file).
  Only `.env` is looked at.

Checked by `copy-settings.test.ts` and, in the core, `copy-example-names.test.ts`.
