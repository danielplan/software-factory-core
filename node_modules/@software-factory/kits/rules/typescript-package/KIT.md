# How a TypeScript package is built

Shared code other products use: types, schemas and rules they must agree on,
given out as a package, without screens, a server or settings of its own.

## The libraries

Libraries first: one per job, the one named here. A job no table has gets what
the platform gives, then a widely used, maintained library, and its row, with
why, in the product's `BLUEPRINT.md` under `## Libraries` (the same columns).
Code of your own only as a row that says why no library fits. Another library
is fine when the plan or the blueprint names it and says why.

| Job                     | Library         | Why                                       |
| ----------------------- | --------------- | ----------------------------------------- |
| Schemas and their types | **zod** (`zod`) | one schema is both the check and the type |

## The shape

- One way in: package.json says what it gives (exports, with their types), and
  products import only that.
- One zod schema per kind of thing, its type inferred from it.
- Nothing happens on import: no files read, no settings, no network.
- A change reaches every product that uses it in the same piece of work: build
  the package, then run each user's check. A change that would break stored
  data comes with a migration, or keeps the old shape readable.

## How we test

Unit tests for every rule and for the schemas' edge cases: what they accept,
what they refuse and what they say when they refuse.

## What Kobble needs

`product.json` names `verify` (the build and the tests) and, as `prepare`, the
build that makes a copy ready for the products that use it.
