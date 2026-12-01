# Embed the factory in another app

[Knowledge base](../index.md) · [How-to guides](index.md)

**Type:** How-to · Answers: how does another app start a project's factory, without Kobble's page, with kits and extensions of its own?

An app can run a project's factory inside itself and use it through its
API: it starts the factory headless, chooses which extensions run, and can
bring kits and extensions of its own. The start is `startFactory` in
`packages/server/src/app/start.ts`, published by the server
(`packages/server/src/app/index.ts`); a release exports it from the
`software-factory` package, next to the core's published API.

## Steps

1. **Pin the core** in the app's `package.json`, as a project does:
   `"software-factory": "github:<owner>/software-factory-core#release-<version>"`.
2. **Give the project a factory.** Headless, the factory has no page to set
   one up with, so the project needs its `factory/factory.json` (and its
   products) already: made once with the page, or written by the app.
3. **Start it.**

   ```ts
   import { startFactory } from "software-factory";

   const started = await startFactory({
     project: "/path/to/project",
     port: 0, // a free port
     headless: true,
     only: ["factory", "signals"], // Factory runs anyway
     kits: [myKit], // asked before Kobble's to recognise a product
     extensions: [myModule], // the same shape as Kobble's own modules
   });
   if (!started.ok) throw new Error(started.problems.join("\n"));
   // started.address: http://localhost:<port>
   // started.token: its app token, for the API under /api/app/
   // (Authorization: Bearer <token>; decision 0019)
   await started.stop(); // its parts, background work and agents stop
   ```

   What keeps it from starting comes back in `problems`, in plain words: no
   factory yet, a company file that cannot be read, an extension named in
   `only` that does not exist, two extensions or kits with one id, a need or
   a slot not filled, a port already taken. Headless, a factory with any
   problem does not start, as nobody would see the problem on a page.

4. **A kit of the app's own** is written with `defineKit`, as in
   [add a kit](add-a-kit.md), and named in the company file's `kits`. The
   app's kits are asked before Kobble's to recognise a product; Kobble's are
   still there.
5. **An extension of the app's own** is an `ExtensionModule`: its
   declaration (`defineExtension`) and its `serve(host)`, as in
   [add one of Kobble's extensions](add-a-kobble-extension.md). It is put
   together with the same checks as Kobble's own (needs, slots, one id
   each), runs only while installed (named in `only`, or in the company
   file's `extensions` without `only`), and reaches the others only
   through [plugs](../explanation/extensions-and-plugs.md).

From the command line, `software-factory <folder> --headless [--port <port>]
[--extensions <id,id>]` starts it the same way, with Kobble's kits and
extensions only: code of an app's own comes only through `startFactory`
([decision 0020](../decisions/0020-code-extensions-only-from-an-embedding-app.md)).

## Checks of an app's own kit

Inside the running factory, the builder's checks use the kits the app
passed in, so a product on the app's kit gets its kit's `verify`. The git
hooks run `software-factory verify` on their own, outside the app, and know
only Kobble's kits: for a product whose kit is the app's, they run the
product's own `npm run verify` when its `package.json` has one, and say that
the kit's checks run only inside the app.
