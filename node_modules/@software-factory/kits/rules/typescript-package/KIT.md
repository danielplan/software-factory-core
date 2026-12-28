# How a TypeScript package is built

Shared code other products use: types, schemas and rules they must agree on,
given out as a package, without screens, a server or settings of its own.

## The libraries

Libraries first: one per job, the one named here. A job no table has gets what
the platform gives, then a widely used, maintained library, and its row, with
why, in the product's `BLUEPRINT.md` under `## Libraries` (the same columns).
Code of your own only as a row that says why no library fits. Another library
is fine when the plan or the blueprint names it and says why.

| Job                     | Library           | Why                                                                    |
| ----------------------- | ----------------- | ---------------------------------------------------------------------- |
| Schemas and their types | **zod** (`zod`)   | one schema is both the check and the type                              |
| Logs                    | **pino** (`pino`) | one log with levels and fields, in the browser, in Node and on a phone |

## Logs

What the product does when nobody watches (a job, an email, a payment, a
sync), and every failure, leaves a line that says what and why, without
personal data: ids and error codes, never names, addresses, or what somebody
typed. A package takes a
logger from the product that uses it and never writes to the console itself.

```ts
import type { Logger } from "pino";

export function sync(orders: Order[], log: Logger): void {
  log.info({ count: orders.length }, "the sync started");
}
```

The lint refuses a bare `console.log` and an empty `catch`: a failure passed
over on purpose writes a line or says in a comment why not.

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
