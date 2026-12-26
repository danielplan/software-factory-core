# Start over and the prototype setup

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what does Start over do to a running prototype, what is `prototype.reset`, and what prototype setup does the factory keep working?

## Start over

A running prototype has a **Start over** icon in its picture's corner, next to
Bigger and Open in a new tab (`prototype-actions.tsx`, also in the Bigger
panel's header: [Bigger](prototype-bigger.md)). It stops the prototype and runs
the project's `prototype.reset` in the place of `prototype.start`, so it comes
up again on the start page with a fresh database, the same code and the demo's
rows made again. What its [mocks](prototype-mocks.md) remembered is cleared
too. The card shows its usual starting state meanwhile. Nothing
else of the exploration changes (versions, choices, chat). There is no
question first: it is only demo data.

`prototype.reset` is an optional key in `factory/factory.json`, next to
`start`, `stop` and `remove`: a command run in the prototype's copy, told the
same things as `start`, that prints `FACTORY_URL=<address>` once the page
answers, like `start`. It is usually the start command with a flag that makes
the data again (`start --reseed`); a start that already makes its data fresh
each time (Kobble's own) names the same command. Without it, the page does not
show Start over (`canStartOver` on the exploration's page,
`PrototypeMode.startOver` in `prototypes/mode.ts`,
`POST /api/kobble/explorations/start-over`).

What the made-up world of a situation holds (the situations switch) is not
reset by it: pick the situation again for that. A prototype with
`prototype.situations` is told the situation it is in, so Start over keeps it.

## Situations: how a product offers them

The state row on a prototype's frame (an ordinary day, a first visit, a
busy week, a failing service) shows when the page shows them: it reads the
world, or it names them as `?state=` (a prototype that does neither shows no
row). A product offers its states in one of three ways; the project's own
situations come first.

- **A `world` folder**: the product names a folder of situations as `world` in
  its `product.json` (`<key>.json` each). The exploration's prototypes share
  one live world they read through `FACTORY_WORLD_URL`; switching starts it
  again from the situation ([Made-up worlds and states](prototype-states.md)).
- **No world of its own**: Doodle makes one from the product's data, with the
  general states the change handles (empty, first visit, busy, long values,
  failing, slow, old record: only the ones it names) and the states it finds ([Made-up worlds and states](prototype-states.md)).
- **Its own demo**: `prototype.situations` in `factory/factory.json` lists
  them, each a `key` (lower case letters, digits and dashes, for example
  `first-visit`, `ordinary-day`, `busy-week`) and a `name` the team reads. It
  needs `prototype.reset`. Switching stops the prototype and runs `reset` with
  `FACTORY_SITUATION=<key>`, so `reset` makes the data for that situation
  (the demo's rows of a first visit, of a busy week) before it prints
  `FACTORY_URL=<address>`; the frame then loads again on its page. `start` is
  told `FACTORY_SITUATION` too, the first situation by default. Switching is
  for each prototype (`PrototypeMode.switchTo`; the run says its `situation`).
  - **The situation is kept** beside the copy (`prototypes/kept-run.ts`), so a
    prototype is in the same one after the factory restarts, and the row says
    it.
  - **While it is made**, the run says `switching` (the situation being made);
    `situation` is still the one it showed until it runs. The card says what
    is made ("Making the data for “A busy week”") in place of the start
    command's lines.
  - **The one already on does nothing**: switching to the situation a running
    (or starting) prototype shows, or is made for, starts nothing. Start over
    is for starting again.
  - **Only what the copy knows is offered.** The run says which situations its
    own copy of the code knows (`knows`: the keys its company file names for
    its prototype); a branch older than the situations names none, its demo
    ignores `FACTORY_SITUATION`, so none is offered or switched to.

A factory that names both gets the switch of its own situations; the world is
still passed to the prototype.

## The setup the factory keeps

Decision 0055. Once the factory runs, a project with a product people see but
no `prototype.start`, no `prototype.demo` or no `prototype.reset` gets one card
for the builder, **Keep the prototype setup working**, in To do, saying what
the setup must do (start, demo, reset, signed in on every page, shown in the
board). A start the team wrote that stops coming up gets the same card, with
what it printed. One at a time: while one is open, nothing more is filed
(`extensions/explorations/prototype-upkeep.ts`). The upgrade to 0.15.34 tells a
factory with a start and no reset, in a line, to add one
(`upgrade/prototype-reset.ts`).

Kobble's own prototype runs its server on a demo project that has no board, so
asking for the board here must fail quietly: a server that throws at start
never answers, and the start command gives up.

## Checked and not checked

Tested: the reset command in place of start, the stop command first, the
route, `canStartOver`, the upkeep card and the migration, a switch that shows
what it is made for and leaves the one already on alone, the situation kept over
a restart, and a situation the copy does not know (`prototype-start-over.test.ts`). Looked at in the
browser: the icon row on the card and in the Bigger panel. Not tried: a real
product's reseed.

## A Kobble started in a copy is on its own

Prototype commands, checks and sessions in a copy are told a
`SOFTWARE_FACTORY_HOME` beside the copy, so a Kobble started there never sees
the owner's list of projects, cards or working copies. They are told
`KOBBLE_TRIAL=1` too, so it sends feedback to
[a made-up board](feedback-board.md#in-a-trial).
