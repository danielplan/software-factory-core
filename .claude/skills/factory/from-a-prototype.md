# Building from a prototype

Read this with [board.md](board.md) when the card names a prototype branch
(`proto/…`) and its variant: the team agreed that screen, so you start from
its code, not from the card's words.

- Fetch the branch (`git fetch origin <branch>`), read what it changed
  (`git diff origin/main...origin/<branch>`) and bring the agreed variant's
  files into the product, keeping its layout, components, styles, words and
  behaviour.
- Replace only its stand-ins: the made-up data (the real data instead), the
  variant switch and the other variants, words written into the screen (into
  the catalogue), shortcuts; then add the tests and checks.
- **The prototype shows the whole page it changes**, so build the whole page,
  not only the changed part.
- **Its states are the full list, not a start.** Each opens by its address
  (`?state=<name>`): build every one and make each hold in your build. A state
  that seems missing is a question on the card, not yours to invent.
- Open the prototype and your build side by side (`?variant=<key>`, and each
  `?state=<name>`) and make them look the same before you call it done; say
  any difference you had to make in the run, with why.
- A card that says the prototype is "not the reference" or "only a sketch"
  while naming one is wrong: ask on the card instead of guessing.
