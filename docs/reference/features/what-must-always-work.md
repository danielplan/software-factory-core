# Kits, and what must always work

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what is Bolt told about a product, and what keeps working?

## Where each thing stands

| Where                                  | What it holds                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| Skills and guides                      | how the factory works                                                           |
| The kit (`packages/kits/rules/<kit>/`) | an idea of how this kind of product is built and tested, with recommended tools |
| The conversation                       | what this product needs, such as who signs in and where it runs                 |
| The product's `BLUEPRINT.md`           | what was decided for this product, and what must always work in it              |
| The card's plan                        | what this card has to prove                                                     |
| `AGENTS.md`                            | what the project is, its products, what does real harm, and where the rest is   |

A product's blueprint, and the team's `docs/reference/conventions/`, win over
its kit.

## Bolt and Try it get the kit

The first message of Build and Try it (`builder/products-built.ts`) holds, for
each product in the copy, its kit's `KIT.md` in full, once per kit, and where
its blueprint's list is, or that there is none yet. The known traps
(`lessons.md`) and the page every kit shares
(`rules/shared/every-product.md`) are written beside the step's own pages.
A kit an app brings with a plain list of files works too: the first file is its
page.

## What must always work

A list under `## What must always work` in each product's `BLUEPRINT.md`: three
to seven journeys, one plain sentence each; for a product without screens, what
the products using it rely on. Each has a test that fails when it breaks, and a
browser test for one always runs in `verify`. Doodle suggests a journey when a
plan adds something this important; Bolt adds it. A product without a list gets
a draft from the first card Bolt builds in it, said on the card's page. A
journey is changed or taken out only when a person agreed. Try it looks at the
journeys a card touches. No check reads the list; the `build` page asks for it.

The starters' blueprints begin with their one journey, and the web app
starter's `verify` runs its browser tests (fetching Chromium's headless shell
when it is missing). An upgrade does not change an existing product's `verify`.

## Recommended tools

A kit's `## What many products need later` table names a tool for what many
products need later (sign-in, long lists, going live). Doodle gets the tables
of the project's kits (`explorations/doodle-files.ts`) and, on every turn, each
product's `package.json` packages and `BLUEPRINT.md` (cut after 12,000
characters): left to look for itself, it named the kit's tool without reading
them. It suggests first what the project already uses, and brings a tool up only
when a plan needs it.

## The upgrade

"How every product is built" is no longer in the `AGENTS.md` template. The
upgrade takes out the lines still word for word the template's and names what a
team wrote or changed (`upgrade/product-rules-moved.ts`).
