# Acme, an example company

A made-up company's project with its factory, as the core makes one, and
Kobble's own **real environment** ([the feature](../../docs/reference/features/environment.md),
[decision 0083](../../docs/decisions/0083-every-factory-tests-in-a-real-environment-it-keeps-working.md)):
the demo of its prototype setup, which the tests that cross parts run in.

- `factory/`: the company file (`factory.json`, with its products and its
  prototype setup) and the history (`runs/`), and the records Kobble keeps in
  `factory/kobble/`: a board with a card in every stage (`cards/`), signals
  from every source, explorations (open and done, with a drawing and a
  prototype), personas and persona tests.
- The **Shop** (`shop/`, a React web app) and the **Orders service**
  (`orders/`, a NestJS backend) are real products of their kits. Here is only
  what is Acme's own (`product.json`, `BLUEPRINT.md`, the Shop's theme with its
  quoted fonts, the Orders' made-up world); the rest of each is its kit's
  starter, laid under them when the environment is made
  (`packages/server/src/environment/`), so they follow the kits. A file here
  that copies one of the starter's fails the tests. Orders starts with
  `pretend-orders.mjs` (no Docker, no database), so System can start it.
  It shows the outside made up: `POST /api/orders` writes an email that is
  read on `/api/outside`, and `POST /api/situation/sold-out` sells everything.
- `prototype-start.mjs` starts the Shop's live prototype.
- `live-export.json` is a made-up export of the live shop, to try the Signals
  page without a live app (see [the live export](../../docs/reference/live-export.md)).

Start Kobble on it with one command, at the top of the core's repository:

```
npm run acme
```

It makes a fresh project next to the repository, with Acme's board on this
computer (the builder is off: nothing builds the made-up cards unless you
switch it on in the Factory page), and prints the address to open. The core's
tests load this company; a card that changes what a product keeps updates it in
the same card.
