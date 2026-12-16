# Which checks run for a change, and what a card says when none did

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The builder's checks](factory-checks.md)

**Type:** Reference · Answers: which products' checks does a change run, how do shared folders count, what does a card say when no check ran, and how does Kobble check itself?

## Which checks a change runs

The builder runs the `verify` command of every product with a changed file in
its folder (`checksFor` in `packages/server/src/extensions/factory/builder/checks.ts`).
A product can also name other folders in `alsoChecks` in its `product.json`:
folders from the project's top (`"."` is all of it) whose change its `verify`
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

Kobble's two products are `packages/server` and `packages/dashboard`, and
`packages/core`, `kits`, `launcher`, `skills` and `knowledge-base` are in none.
The server's `product.json` carries the check for all of them
(`"alsoChecks": ["."]`): a card that changes the page, the server, a shared
package or only docs runs it once, so no change goes unchecked.

Its command is `scripts/verify-kobble.ts`: the type check, the lint and the
tests, for what the change can reach. A package can reach the packages that
import it (and a test that reads its files by their path), so a change to the
core is checked everywhere and one to `launcher` in the launcher, the server
and the page. The changed files are compared with the merge base with
`origin/main`, uncommitted and new ones too. What cannot be told (a file outside
`packages/` other than `docs/` and `factory/`, a package's `package.json`, no
branch to compare with, nothing changed) is checked everywhere. The test that
reads every file of the project (`no-company`: what git tracks, and new files it does not ignore) always runs. The whole suite takes
about eight minutes on this computer, and checks run one at a time.

Its recheck command (`--again`) runs only what failed in the run before (its
type check, its lint, its failing test files, kept in `node_modules/.cache`),
and says "No tests found" when nothing failed, so the factory runs the whole
check. Kobble's own factory runs the release it pins
([decision 0097](../../decisions/0097-kobbles-own-factory-runs-the-release-it-pins.md)):
`alsoChecks` and the new sentences act here after its next upgrade.
