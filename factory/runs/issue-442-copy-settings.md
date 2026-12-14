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

- `core/src/copies/settings-files.ts`: `exampleOf` (the three example names), `workspace.ts` makes the copy's files from any example.
- `server/.../builder/copy-settings.ts`: `productSettingsOf`, `builderEnvOf`, `withMissingSettings` (`.env` ignored by git and absent in the copy);
  `jobs.ts` uses them for the builder's prompt and session.
- Tests: `core/test/copy-example-names.test.ts`,
  `server/test/copy-settings.test.ts`. Docs: new page `docs/reference/features/copy-settings.md`.

## Checked

Tests near the change, type check, eslint, prettier. No migration: nothing a company writes changes.

## Later

- Only `.env` is looked at for a missing example, not `.env.test` and the like.

## Refactor review

Reviewed the diff against the plan and its callers (`jobs.ts` is the only one). Findings, all small and
behaviour-preserving, made: `productSettingsOf` builds its result with `Object.fromEntries` instead of
`Object.assign` and a type cast; an unneeded type annotation and import removed; a stacked comment in
`settings-files.ts` joined. Left as they are: the factory is loaded once per helper (cheap, once per turn);
the check looks at `.env` only (under Later). Tests near the change, type check and eslint pass again.

## Result (feature check)

**What was built.** The builder's session in a copy gets each product's copy settings (its database name, data folder, ports), filled in for the copy. `.env.sample` and `.env.template` make a copy's settings file like `.env.example`. When a product ignores `.env` in git and the copy has none, the builder's prompt names the file, says the owner's is never brought, and asks for a note under **Noticed**.

**How to try it.** This card changes no screen: it changes what a builder's session is given. Run
`node --experimental-strip-types --test-isolation=none --test packages/core/test/copy-example-names.test.ts packages/server/test/copy-settings.test.ts`
(6 tests). In a real build, a card for a product whose server keeps its database address in an ignored `.env` shows the copy's own `DATABASE_NAME`-style settings in the session and, with no example, the "Settings files this copy lacks" section in the prompt.

### Journeys

1. **A person wants the page to still work.** Steps: open the dashboard at the copy's address, read Home. Happened: Home loads with its lists and counts. Two console errors (a `<button>` inside a `<button>` in Sprocket's "Ask anything" bar, `SprocketAsk`/`Face`); not from this branch, which touches no dashboard file. ![Home](factory/runs/issue-442-page.png)
2. **A builder's seed script wants the copy's database address.** Not clicked: no screen shows it. Checked by `copy-settings.test.ts`: the session's settings hold the product's `copyEnv` filled in for the copy, with the copy's place and test settings winning on a clash. The test product is a made-up fixture, not a real build.
3. **A copy has only `.env.sample` / `.env.stage.template`.** Checked by `copy-example-names.test.ts`: the copy's `.env` and `.env.stage` are made from them, and the owner's `.env` content never appears.
4. **A product ignores `.env` and has no example.** Checked by `copy-settings.test.ts`: the prompt names `api/.env`, says the owner's is never brought, asks for a note under Noticed, and sits before "Your answer". A product with the file, or that ignores nothing, leaves the prompt unchanged.

Not checked: a real builder turn against a real product (needs a live agent session); `npm run check:docs-follow` passes.

### Later

- Only `.env` is looked at for a missing example, not `.env.test` and the like (as the builder noted).
- Home shows a console error: a `<button>` inside a `<button>` in the Sprocket bar (`SprocketAsk` with `Face`). Not from this card.
