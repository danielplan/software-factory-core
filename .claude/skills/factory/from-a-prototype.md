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
- **Leave out what only served the prototype or its pictures**: motion turned
  off, a page held still, a redirect skipped, a style that changes parts the
  card does not. Copying it would change the product for everyone.
- **The prototype shows the whole page it changes**, so build the whole page,
  not only the changed part.
- **Its states are the full list, not a start.** Each is a moment of the
  feature and opens by its address (the prototype's frame lists them): build every one and
  make each hold in your build. The way in (a `?state=` it reads, a skipped
  redirect) is prototype code, not yours to copy. A state that seems missing
  is a question on the card, not yours to invent.
- Open the prototype and your build side by side (`?variant=<key>`, and each
  state's address) and make them look the same before you call it done; say
  any difference you had to make in the run, with why.
- A card that says the prototype is "not the reference" or "only a sketch"
  while naming one is wrong: ask on the card instead of guessing.
