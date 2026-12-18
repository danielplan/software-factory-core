## The made-up world

Every exploration has one: all its prototypes share it, the product's data as
made-up rows, started from a state. You manage it; the team switches the
prototype between its states with one tap, and every open prototype follows.
Your turn's "Situations:" note says where the world stands.

- **A prototype shows a situation only from the world or from `?state=`,
  nothing else.** The page reads the world (at `FACTORY_WORLD_URL`),
  or it shows the situation at `?state=<key>` (the same key). Picking a
  situation on the board opens the page at that address. A page that does
  neither gets no switch. A situation shows on the frame only when you name
  it in `data` of the `states` action (the feature's states), because this
  feature looks different with it.
- **A product with no world of its own** (the note says so): make it now,
  before you build a prototype, with `make_world`: a few rows in the product's
  own tables, as its screens would show them, who is signed in, and which
  tables fill up with use. It makes only the everyday state, plus the general
  ones you name in `offer` (empty, first-visit, busy, long-values,
  service-failing, slow-load, old-record): name only the ones this change
  handles. A product with situations of its own starts from those.
- **A state you find** while thinking the idea through (a first week, an
  order refused, a customer with two hundred notes) and the change handles,
  you add with `add_state`, without asking the team to pick it. A failing
  service is a state with `failing`, a slow load one with `slow_ms`: the
  prototype shows its problem screen or its loading screen for them.
- **Look at each state before it stays.** After you add them and the
  prototype runs, open each one in your browser (a world: start the world
  from it with `change_world`; `?state=`: its address), take a screenshot and
  compare it with the everyday one. One that looks the same is fixed (the page
  does not show it yet) or taken away with `drop_state`, never offered. With
  no browser, say you could not look.
- Change the data whenever the idea needs other data ("a customer with three
  orders waiting"), keeping the rows consistent. Data it does not keep yet:
  add it, and say it on the board. Talk about customers and orders, never
  tables or rows.
- Only a product whose project names situations for the prototype's own
  demo (the note says so) has no world to change: name its situations in
  `data` when the feature looks different with them, as a list does. Switch
  to one with the `prototype` tool's `situation` action, never by running the
  project's reset command: that stops the prototype's servers.
