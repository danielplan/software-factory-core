# Which checks run for a change, and what a card says when none did

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The builder's checks](factory-checks.md)

**Type:** Reference · Answers: which products' checks does a change run, how do shared folders count, and what does a card say when no check ran?

## Which checks a change runs

The builder runs the `verify` command of every product with a changed file in
its folder (`checksFor` in `packages/server/src/extensions/factory/builder/checks.ts`).
A product can also name other folders in `alsoChecks` in its `product.json`:
folders from the project's top (`"."` is all of it) whose change its `verify`
command checks too, such as the shared packages it builds on. Optional; a
product without it is checked for its own folder alone, as before. The push
hook (`software-factory verify --pushed`) reads the same field, and merge on
green runs the same checks on main.

A fix after a red round runs the check again when a file changed since in its
folder or in one it also checks ([the builder's checks](factory-checks.md)).

## When no check ran

A card says "every check passes" only when checks ran. When no product with a
`verify` command holds a changed file, the card says so in plain words and
what to add, in every sentence that said it before:

- ready for review: "Built, but no checks ran (Kobble's server has no verify
  command): the pull request is ready for your review." and the line to add a
  `verify` command to the product's `product.json`;
- not merged by itself (the feature check saw only part, or something was not
  proven): the same start, then why it waits;
- merged on green, or left for review when it cannot merge, or sent to be built
  again when main moved on: the same words (`no-checks.ts`: `uncheckedReason`,
  `builtWords`), and a merge on green says nothing was checked before the merge
  or on main after it;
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
