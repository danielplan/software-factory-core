
## Result (feature check)

**Built:** a prototype is joined to what it is built from the moment it goes on
the board: `basedOn` on Doodle's `prototype` tool (`start`, `variant`), one
arrow from each thing; a choice's ways keep their arrow and letter label.

**How to try it:** open an exploration with a choice (the demo's X-2), ask
Doodle in the chat to build a prototype of way A based on the idea and the
choice; while it builds, the prototype's card is on the board with arrows from
the idea and from the choice (labelled A). Stop it: card and arrows stay, with
Doodle's message and Try again.

### Journeys

1. **A person wants Doodle to build a prototype of a way and see what it is built from.** Steps: Explorations, X-2, asked Doodle in the chat to build way A from the idea and the choice. Happened: within about 20 seconds the Prototype A card was on the board (Doodle drawing steps in the chat) with an arrow from the idea and an arrow from the choice labelled "A" (board.json: `idea>prototype-a` unlabelled, `choice-1>prototype-a` "A", card `making`). No console errors, no failed requests. ![the card while it builds](factory/runs/issue-493-asked-doodle.png)
2. **A person wants to see what a build that stops was meant to be.** Steps: pressed Stop in the chat during the build. Happened: the card and both arrows stayed; the card shows "Doodle could not get your app to start …" with Try again. ![the stopped prototype](factory/runs/issue-493-stopped.png)
3. **A person comes back to the page in the middle.** Steps: reloaded the exploration after the stop. Happened: card and both arrows still there, no console errors.
4. **A prototype of a choice's ways, as before.** Covered by journey 1: the choice → prototype arrow with its letter label is the same as today's.
5. Plus `prototype-based-on.test.ts`: 5 of 5 pass (one way with sketches, a choice's ways, an unknown id refusing the start, a variant, a failed build).

**Not checked:** a build that runs to the end (the demo project has no app to
build on, so Doodle could not start one), a variant's arrows in the browser
(tested only by the test file), an arrow from a drawing (the demo board has
only an idea and a choice). The team's own sketch cards' arrows are not drawn
yet, as the builder noted.

### Fixed while checking

Nothing to fix.

### Later

- The console shows a React error on every page: `<button>` inside `<button>`
  in Sprocket's closed bar (`SprocketAsk`/ "Meet Sprocket and the team" inside
  "Ask anything"). Not part of this card.
