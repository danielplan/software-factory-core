# Card #442: The build copy has no settings file for the product's server

Card: https://github.com/danielplan/software-factory-core/issues/442

## Plan (from the card)

- The builder's session in a copy also gets each product's copy settings
  (`copyEnv`), filled in for the copy, so scripts it runs reach the copy's database.
- `.env.sample` and `.env.template` count as examples, like `.env.example`.
- When a product ignores its `.env` and the copy has no example, the builder's prompt names the file,
  says the owner's is never brought and asks the team to add an example (under **Noticed**).
- The owner's settings still never go into a copy.

## Done

- `core/src/copies/settings-files.ts`: `exampleOf` (the three example names), `lacksSettingsExample`
  (`.env` ignored by git, absent, no example); `workspace.ts` makes the copy's files from any example.
- `server/.../builder/copy-settings.ts`: `productSettingsOf`, `builderEnvOf`, `withMissingSettings`;
  `jobs.ts` uses them for the builder's prompt and session.
- Tests: `core/test/settings-without-example.test.ts`, `agents-and-copies.test.ts`,
  `server/test/copy-settings.test.ts`. Docs: `docs/reference/features/factory-checks.md`.

## Checked

Tests near the change, type check, eslint, prettier. No migration: nothing a company writes changes.

## Later

- Only `.env` is looked at for a missing example, not `.env.test` and the like.
