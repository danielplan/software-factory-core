# Which checks run for a change, and what a card says when none did

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The builder's checks](factory-checks.md)

**Type:** Reference · Answers: which products' checks does a change run, how do shared folders count, and what does a card say when no check ran?

## Which checks a change runs

The builder runs the `verify` command of every product with a changed file in
its folder, or in one it also checks (`checksFor` in `packages/server/src/extensions/factory/builder/checks.ts`).
A product can also name other folders in `alsoChecks` in its `product.json`:
folders or single files from the project's top (`"."` is all of it) whose change its `verify`
command checks too, such as the shared packages it builds on. Optional; a
product without it is checked for its own folder alone, as before. The push
hook (`software-factory verify --pushed`) reads the same field.

A fix after a red round runs the check again when a file changed since in its
folder or in one it also checks ([the builder's checks](factory-checks.md)).

## When no check ran

A card says "every check passes" only when checks ran. When no product with a
`verify` command holds a changed file, the card says so in plain words and
what to add, in every sentence that said it before:

- ready for review: "Built, but no checks ran (Kobble's server has no verify
  command): the pull request is ready for your review." and the line to add a
  `verify` command to the product's `product.json`;
- not merged by itself (nothing is ticked, or a person has to look): the same start, then why it waits;
- merged, or left for review when it cannot merge or main moved every time:
  the same words (`no-checks.ts`: `uncheckedReason`, `builtWords`). No verify
  command is not an open line on the page: a card that
  [works](merging.md) still merges, and says that no checks ran;
- main brought in on a pull request: "no checks ran on it (why)".

The words the page and the card panel put on a note by its kind alone (a
card's history line, the panel's headline) cannot know whether a check ran, so
they say what happened, never that the checks passed: "Ready for review",
"Merged by itself". What the checks did is in the note's own text.

The reason names the products with changes and no `verify` command, or says the
changed files are in no product. The library, extension, knowledge and record
checks still run; they are not the product's own.

## Kobble's own checks

Kobble's two products are `packages/server` and `packages/dashboard`;
`packages/core`, `kits`, `launcher`, `skills` and `knowledge-base` are in none.
The server's `product.json` runs the whole `npm run verify:all` and names the
shared packages, the page, `scripts`, `examples` and the root settings in
`alsoChecks`, so a card that changes any of them is checked. A card that
changes only `docs/` or `factory/` runs no product's check, and says so.

## A check of parts

`verify` under `commands` in a `product.json` is one command, or a list of
named parts that run side by side ([decision 1053](../../decisions/1053-merging-does-not-hold-up-the-factory.md)):

```json
"verify": [
  { "name": "tests", "command": "npm run test:coverage", "after": "build" },
  { "name": "lint", "command": "npm run lint" },
  { "name": "build", "command": "npm run build" }
]
```

`after` names an earlier part that must end first; only a part that reads
what another writes needs it, so list `build` before anything that says
`after: "build"` and put the longest part first among the free ones. All parts
run to the end, also when one is red, and each red one is named with its own
output. How many run at once follows the computer's cores (half of them, at
most four; `packages/core/src/products/verify-parts.ts`, one runner for the
factory, `software-factory verify` and the push hook). A product with one
command works as before; an existing product changes to parts by writing the
list in its `product.json` (no upgrade does it). A new product made from a
starter has them. Kobble's own `verify:all` runs its parts side by side itself
(`scripts/verify-all.mjs`), as its `product.json` stays one command until a
release with parts is the one that builds Kobble.
