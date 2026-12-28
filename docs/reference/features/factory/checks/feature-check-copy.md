# What Mimic's copy has instead of keys

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [Mimic tries it, the step](feature-check.md)

**Type:** Reference · Answers: what does Mimic's copy have where the owner's keys and accounts are missing (stand-ins for the outside world, the real AI), and when is the AI real?

Mimic's copy does not get your settings files, and reaches no outside service
with your keys. What needs a key or an outside
account is made up (a stand-in), unless you set up an entry only for trying. The
AI is made up too, until how it behaves is what is tried.

## Stand-ins

A product declares stand-ins for what its copy cannot reach, such as the code
host: what they stand in for and the settings that switch them on. The factory
adds those settings when it starts a product in a copy: for
[Build](step-products.md), Mimic, [Try it](try-it.md) and
[Sieve's try-out](../../signals/sieve-try-out.md).

Your own app and a command an agent runs itself never get them. Mimic is told which stand-ins run, and says on
the card's page that they stood in.

What you set up [only for trying](../factory-keys.md), such as a test account,
does reach the copy, with a way out to that service only.

### A stand-in sign-in

The copy has no account, and Mimic never makes one. A product with a feature
behind sign-in declares a made-up login, never a real account. The product
creates that user itself, only when its stand-in setting is on. Mimic is told
the login and signs in on the product's real sign-in page.

When the card's feature sits behind sign-in and the product has no made-up login,
Bolt adds one in the same card and pull request.

## The real AI

A pretend AI answers what it was told to, so it can never show what the real one
does. When how the AI behaves is what a card promises, Mimic switches the real
one on for that one copy ([the switch](../copies/closed-copies.md#the-ai)) and
restarts the product.

- A product says which AI its copy can reach without a key of its own, and how
  to bring it into a situation that shows a feature.
- Mimic is told this for every product the factory started, a server behind a
  page too.
- No AI run for a card that does not touch the AI.
- A usage limit or an unreachable Claude pauses the card as for any run.

Kobble's own server declares it for its demo project
([trying the AI in a copy](../../../lessons/working-on-kobble/trying-the-ai-in-a-copy.md)).

## A product with a built version

What users get is often built: a release build shortens names, and what breaks
only then never shows on the sources. A product may say so (`tryBuilt` in its
`product.json`), and then, on a card that changes a folder it names:

- Mimic's copy serves the built version, from the first look to the last. After
  a repair it is built again before Mimic looks again.
- Before Mimic looks, the factory runs the product's own check of the built
  version, without AI. A failure goes back to Bolt like any other finding,
  with what the check said, and Mimic is not asked.
- A card that doesn't touch those folders waits for neither.

Not found by this: two cards that each work alone and break together, and a
file missing from a finished package.

Kobble's own page does this ([decision 1133](../../../../decisions/1133-try-it-tries-the-built-page.md)):
its check (`scripts/check-built-page.mjs`) opens the main pages, a card with
buttons, a sketch with controls, a prototype's frame, the microphone's
worklet and the marketplace on a phone in each language. A script error, a
stopped card or a phone page that scrolls sideways fails it.

## A situation for your Try it

A product may also say how a situation is made for the **Try it** button
([Try it](try-it.md)). Mimic is told in which words to ask for one.

## For agents

| What                                            | Where                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| Starting a copy's products with stand-ins       | `packages/server/src/extensions/factory/builder/copy-servers.ts` |
| What the prompt says about them and the real AI | `builder/copy-stand-ins.ts`                                      |
| Entries only for trying                         | `builder/copy-trying.ts`                                         |
| The built version and its check                 | `builder/try-built.ts`                                           |
| Closing the copy, the AI's switch               | `packages/server/src/outside/closed-copy.ts`                     |
| A product's own stand-ins (backend starter)     | `packages/kits/starters/nestjs-backend/src/outside/`             |

- The fields are in a product's `product.json`: `standIns` (`about`, `env` with
  `{copy}` filled in, `signIn` with `user` and `password`), `realAi` (`about`,
  `how`), `tryIt` and `tryBuilt` (`when`: folders from the project's top, the
  product's code when none; `env`; `check`, run in the product's folder once
  the copy runs, with `FACTORY_PRODUCTS_BUILT=1` when it did start; `about`,
  told to Mimic). All are optional, so nothing is migrated.
- The rule for Bolt to add a login is in `packages/skills/skills/build/docs/keys.md`.
- What the real AI of Kobble's demo sends as feedback goes to
  [a made-up board](../../everywhere/feedback-board.md#in-a-trial).
