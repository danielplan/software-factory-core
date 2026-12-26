# Mocks on the real backend

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: how does a prototype run on the real backend, what is mocked, and what does the builder get?

Why: [decision 1054](../../decisions/1054-real-backend-only-the-new-is-mocked.md).

## Running

`prototype.start` is told `FACTORY_MOCKS_URL`, the address of a small server
Kobble starts beside the prototype. The command starts the product's backend in
the copy, points the app's backend address at that URL and prints
`FACTORY_BACKEND_URL=<the backend's address>`. Run the backend in its watch mode, or a change to it shows only after **Start
over**. The mock server answers what is
mocked and passes everything else on, WebSockets too. A backend that does not
answer says so (502); it is never quietly mocked. With no
`FACTORY_BACKEND_URL`, the list says the whole backend is mocked.

The React web app and Expo starters do this when the start command sets their
backend's address. An app and backend in one program builds the new request in
the copy and only marks it.

## A mock

A file in the copy's `prototype-mocks/`, committed with each version, so going
back brings the right ones back:

```js
export default {
  name: "Saving a pick-up time",
  request: "PUT /api/orders/:id/pick-up",
  takes: "{ time }",
  gives: "the time",
  notYet: "The daily report doesn't know it yet.",
  answer: ({ params, body, memory, real }) => ({ body: { time: body.time } }),
};
```

`memory` is kept beside the copy, through reloads, changes and restarts, until
**Start over**. `await real()` is the backend's answer, to add a field to.
Without `answer` the file only marks; without `request` it names what stays
made up (what would leave the computer). The server reads the files again when
they change, and runs closed like the rest of the [prototype](closed-copies.md).

## For the builder

The card from a hand-off, or `card agree --prototype`, lists each mock of the
prototype's branch: request, what goes in and out, what does not know it yet,
and to start from that branch. Each is built for real and its file deleted; the
factory's checks fail while one is left.

## Where it lives

`packages/server/src/prototypes/mocks/`; `mode.ts`; the run's `mocks`; Doodle's
words in `run_app` and `building.ts`.
