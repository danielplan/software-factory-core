# Start over and the prototype setup

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what does Start over do to a running prototype, what is `prototype.reset`, and what prototype setup does the factory keep working?

## Start over

A running prototype has a **Start over** icon in its picture's corner, next to
Bigger and Open in a new tab (`prototype-actions.tsx`, also in the Bigger
panel's header: [Bigger](prototype-bigger.md)). It stops the prototype and runs
the project's `prototype.reset` in the place of `prototype.start`, so it comes
up again on the start page with a fresh database, the same code and the demo's
rows made again. The card shows its usual starting state meanwhile. Nothing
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
reset by it: pick the situation again for that.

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
route, `canStartOver`, the upkeep card and the migration. Looked at in the
browser: the icon row on the card and in the Bigger panel. Not tried: a real
product's reseed.
