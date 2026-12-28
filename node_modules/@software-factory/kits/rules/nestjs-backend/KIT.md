# How a NestJS backend is built

A server made with NestJS and TypeScript.

## The libraries

Libraries first: one per job, the one named here. A job no table has gets what
the platform gives, then a widely used, maintained library, and its row, with
why, in the product's `BLUEPRINT.md` under `## Libraries` (the same columns).
Code of your own only as a row that says why no library fits. Another library
is fine when the plan or the blueprint names it and says why.

| Job            | Library                                                                                                                              | Why                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| The server     | **NestJS** on its default Express adapter (`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `reflect-metadata`, `rxjs`) | modules, controllers, services, guards and pipes, as the Nest documentation shows |
| Checking input | **class-validator** classes through the global ValidationPipe (`class-validator`, `class-transformer`)                               | Nest's own way                                                                    |
| Settings       | **@nestjs/config** (`@nestjs/config`)                                                                                                | every setting listed and checked at start-up                                      |
| The database   | **Drizzle** with **PostgreSQL** (`drizzle-orm`, `drizzle-kit`, `pg`)                                                                 | typed queries and generated migrations, never SQL built from strings              |
| Email          | **Nodemailer** (`nodemailer`), over the SMTP server the settings name                                                                | sends through any provider, nothing to lock in                                    |
| Transactions   | **nestjs-cls** with its Drizzle adapter (`nestjs-cls`, `@nestjs-cls/*`)                                                              | one transaction across services without passing it by hand                        |
| Tests          | **Vitest** or Jest, with requests sent without opening a port (development only)                                                     | see How we test                                                                   |
| Logs           | **Nest's Logger** (`@nestjs/common`)                                                                                                 | the framework has it                                                              |

## What many products need later

Suggestions for when a plan needs them.

| Need       | Tool                                                       | Why                                                       |
| ---------- | ---------------------------------------------------------- | --------------------------------------------------------- |
| Sign-in    | **Better Auth** (`better-auth`, `@better-auth/*`)          | keeps accounts and sessions in the product's own database |
| Long lists | Drizzle's `limit` and a cursor on an indexed column        | already here                                              |
| Going live | a container the project's own workflow on GitHub rolls out | runs anywhere, deployed by a push                         |

## Logs

What the product does when nobody watches (a job, an email, a payment, a
sync), and every failure, leaves a line that says what and why, without
personal data: ids and error codes, never names, addresses, or what somebody
typed. Server failures are logged already (`src/common/errors.filter.ts`).

```ts
private readonly logger = new Logger(OrdersJob.name);

this.logger.log(`sent the order email for order ${order.id}`);
this.logger.error(`the payment of order ${order.id} failed: ${error.code}`);
```

The lint refuses a bare `console.log` and an empty `catch`: a failure passed
over on purpose writes a line or says in a comment why not.

## Folders

```text
src/
├─ <feature>/                one Nest module per product feature
│   ├─ <feature>.module.ts   what the feature provides; exports only services
│   ├─ <topic>.controller.ts HTTP in and out: paths, who may call, status codes
│   ├─ <topic>.dto.ts        the input classes a controller checks
│   ├─ <topic>.service.ts    what the feature does, step by step
│   ├─ <topic>.repository.ts the feature's database reads and writes
│   └─ <topic>.rules.ts      pure business rules: no Nest, HTTP or database
├─ common/                   errors, settings, access decorators
├─ outside/                  each outside service: the real one and its made-up twin
├─ database/                 connection, schema, health check
├─ setup-app.ts              Express settings shared by the server and the tests
└─ main.ts                   start-up
prototype-world/             the made-up world's situations, as the database's tables
error-codes.json             the refusal codes the apps translate, generated
compose.yaml                 a local PostgreSQL server, for a computer without one
```

A feature uses another only through its module and service, or its pure rules.
Controllers hold no database code, services no HTTP, repositories no workflow.

- Every route says who may call it (`@Public()`, and sign-in's own once there
  is one); a route that names nobody is refused with `route_closed`.
- Every route answers under `/api`, as the kit's web apps call it; `/health`
  stays outside, for the factory.
- Every refusal is a code with its status and an English fallback sentence,
  `throw new AppError(code, params?)`, answered as
  `{ error, message, params?, fields? }`; a server failure hides its details.
  The codes are one list (`common/error-codes.ts`), and `error-codes.json`,
  generated from it, is what the apps translate. The server writes no
  sentences for people into its answers.
- Writes that touch several records run in one transaction.

## How we test

- HTTP tests build the app with test doubles for its services, without a
  database; they and the coverage floor are part of `verify`.
- `npm run test:integration` runs against a real database of its own, one per
  working copy; the tests use unique identifiers and remove their own records,
  and each made-up situation is written into it.
- **Who may see what is a test:** every route that gives out or changes
  people's data is tried as a member who may not.

## What Kobble needs

- `product.json` names the commands: `start` (`npm start`, which makes and
  updates the database, builds and runs), `verify` (every check) and, for a
  slow suite, `recheck`: `verify`'s checks with only the tests that failed
  last time.
- The factory waits up to three minutes for `/health` when the code has that
  route, and will not start a backend whose `.env.example` has no `.env`
  beside it.
- The database is a setting (`DATABASE_URL`), the product's decision.
  `DATABASE_NAME` names another database on the same server, and the product's
  `copyEnv` gives each working copy its own
  (`"DATABASE_NAME": "<name>-{port:<id>}"`).
- The made-up world follows the schema: `prototype-world/<key>.json` are the
  situations the factory's prototypes share, written as this database's
  tables, and `product.json` names the folder as `world`. A schema change
  updates every situation in the same change.
