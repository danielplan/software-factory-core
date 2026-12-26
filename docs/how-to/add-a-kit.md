# Add a kit

[Knowledge base](../index.md) · [How-to guides](index.md)

**Type:** How-to · Answers: how do I teach the factory a new kind of product?

A kit teaches the factory one kind of product: how to recognise it, run it,
check it and make a new one, and the rules and libraries for building it.
The kits are in `packages/kits/`; the kit's type is `kitSchema` and `Kit` in
`packages/core/src/extensions/extension.ts`.

## Steps

1. **Is it a kind?** A kit is for a kind of product many companies have,
   such as a framework. One company's way of working goes in its own
   conventions instead.
2. **The kit's code.** `packages/kits/src/<kit>.ts`, written with
   `defineKit`, after a similar kit (`packages/kits/src/sveltekit-app.ts` for
   a web app). It gives:
   - `id`, `name`, `about` and the `kind` a `product.json` names;
   - `commands` a product of this kind usually has (its own win), and its
     check command, which the factory runs before a pull request;
   - `detect(folder)`: whether existing code is such a product, with its
     name, commands and port;
   - `partsFor(product)`: the programs that run it, with what the launcher
     needs to know: the address that answers once it is ready (`health`),
     how long it may take (`startSeconds`), the settings file it cannot start
     without (`needs`) and what to do when it stops (`help`). Read them from
     the product's folder when only some products of the kind have them;
     the start command is the one `detect` gives and the docs name;
   - `create(folder, name)`: how to make a new one, from its starter or the
     framework's own generator;
   - `mcp`: the tools its agents use (its documentation, its checks).
3. **Add it** to `allKits` in `packages/kits/src/index.ts`, in the order
   kits are asked to recognise a folder; other code stays last.
4. **Its pages.** `packages/kits/rules/<kit>/KIT.md`, one short page that
   every build is given whole, and `lessons.md`, the known traps, opened when
   needed. `KIT.md` holds: its libraries table (one per job), the folders and
   which may use which, how it is tested, and what Kobble needs from a product
   to run, check and show it, exactly. Tools for what many products need later
   go in a table under `## What many products need later`. It recommends;
   what the AI knows by itself, or what a check refuses and explains, stays
   out, and what every kit shares stands in `rules/shared/every-product.md`.
   `npx software-factory rules <product>` prints all three. A kit an app
   brings lists its own files in `rules`; the first counts as its page.
5. **A starter** (optional): a whole empty product in
   `packages/kits/starters/<kit>/` with the kit's standards, checks and, for
   a screen, prototype mode with the shared world's hook, the check that no
   prototype code reaches the real app and click-throughs of its journeys;
   for a backend, the made-up world's folder with its check, its refusal
   codes with their check, and a way to run its database on a computer
   without one. It keeps every promise its kit's page makes, and its blueprint lists what must
   always work in it. It is a
   product of its own with its own `npm run verify`, run in a copy outside
   the repository (`npm install`, then `npm run verify`) after each change;
   the core's checks leave `starters/` out.
6. **Tests** in `packages/kits/test/`: it recognises its kind and refuses the
   others, its parts, its commands.
7. **Docs:** list it in [how Kobble is built](../explanation/how-kobble-is-built.md#kits)
   and the README.
