# Card #582: Doodle reads the product with its reading tools, and expected refusals stop arriving as bugs

Card: https://github.com/danielplan/software-factory-core/issues/582

## Plan (from the card)

1. Doodle's guide (`packages/skills/guides/exploration-prototype.md`) says plainly that looking at the product (listing, counting, showing lines, searching) uses its reading tools (Read, Grep, Glob), never a command.
2. `fileRefusals` (`packages/server/src/extensions/explorations/refusals.ts`) no longer files refusals that are the protection working: a command naming the product's main folder, a `.env` file, a push. It gets the product's folder.
3. Any other refusal is still filed; the protection (`rightsFor` in `turn-prompt.ts`) stays the same.

Checks: unit tests in `packages/server/test/doodle-refusals.test.ts`; the guide's words checked by a test where one already reads the guide.
