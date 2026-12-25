# Starting a copy's products

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Try it, the step](feature-check.md)

**Type:** Reference · Answers: on which ports do a copy's products run, and what does the card say when they do not start?

The factory starts the copy's products with a screen for Implement, the
step Try it, Build, a try-out and a card's Try it button, and stops them afterwards
(`builder/copy-servers.ts`).

## Ports of each copy's own

- **Own ports.** Each copy holds one of 120 places on the computer
  (`placeOf` in `builder/copy-env.ts`), a hundred ports each. A place whose
  copy is gone is free again, and a real copy takes back a place that a copy
  in the temporary folder holds (tests' leftovers once held all 120, and
  copies then started on the usual ports).
- **Every product moves.** A product with a `port` moves to the copy's, other
  code too: its part gets the port and `PORT` (`other-code` kit), which the
  start command reads (`builder/copy-ports.ts`).
- **Products find each other.** A product's `copyEnv` is added in the copy,
  so `"{port:<id>}"` points it at another product's moved port (Kobble's own
  page: `KOBBLE_API_PORT`, read by its dev server's `/api` proxy).
- **A second port is declared.** A product that opens another port names it in
  `product.json` under `extraPorts`, the setting it reads and the usual number:
  `{ "METRICS_PORT": 9100 }`. In a copy each gets a number of its own, given in
  that setting (and to a script the builder runs), and written over the usual
  number in the products' commands and settings. Another product points at it
  with `"{port:<id>:METRICS_PORT}"` in its `copyEnv`. The owner's own run keeps
  what the product's settings say. A port that is not declared cannot be moved,
  so two copies can meet on it.

## When the products do not start

- **One more try.** A product that did not come up is started once more before
  the step stops: a slow first start often works the second time.
- **The card says why:** what the launcher reported for each failing product,
  with the last 15 lines it wrote. A start that took too long also says
  whether its port ever opened (`launcher/src/start-part.ts`).
- **A held port is named,** an extra one too: the port and, when the program on
  it runs in another folder, that folder. The factory never stops it.
- **Try it still runs**, told why, and leaves open what only a running app can
  show; when a person has to look, it ends `needs you`
  (`builder/try-turn.ts`). Build goes on the same way.
- A product that makes its own folder inside a copy's `{data}` starts because
  the factory makes `{data}` itself first (`withEnv` in
  `builder/copy-servers.ts`).
