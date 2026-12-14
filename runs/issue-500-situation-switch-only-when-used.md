# The situation switch shows only when the product changes with it (card #500)

## Request

[Card #500](https://github.com/danielplan/software-factory-core/issues/500).
The situation switch on a prototype (an ordinary day, a first visit, a busy
week) shows only when the product really changes with it, and switching then
shows the prototype in that situation. A product that uses no situations
shows no switch, and Doodle does not offer them.

The agreed plan, in short: (1) the board shows the switch only for a product
with a `world` in its `product.json`, or whose factory names situations for
its prototype; (2) Doodle's turn prompt says whether the product has
situations, and its guide's "The made-up world" applies only then; (3)
`prototype.situations` (key + name) in `factory/factory.json`: switching runs
`prototype.reset` with `FACTORY_SITUATION=<key>`, then the frame reloads on its
page, the first situation being the default; (4) the prototype setup
reference says how a product offers situations.

## What was built

- **Company file** (`packages/core/src/company/company.ts`):
  `prototype.situations`, a list of `{key, name}` (key: lower case, digits
  and dashes, so a command can take it; at least one; no key twice). It needs
  `prototype.reset`: the schema says so.
- **Which kind of switch** (`ExplorationWorlds.kind()` in
  `extensions/explorations/worlds.ts`): `"own"` when the project names
  situations for its prototype, `"world"` when a product has a `world`
  folder, none otherwise. A decision the plan left open: a factory that has
  both gets the project's own (it said what its prototype reads); the world is
  still passed to the prototype. The page's `situations` carries `kind`.
- **Own situations** (`prototypes/own-situations.ts`, `PrototypeMode`):
  `switchTo` sets the run's `situation` and runs the reset command in the
  place of start, as Start over does (a prototype that is starting is started
  again too); `launch` tells every start or reset command `FACTORY_SITUATION`
  (the one picked, else the first), so Start over keeps the situation and a
  prototype opened again starts in it. Nothing is stored: after a restart a
  prototype is in the first situation again, like its data.
- **Route** (`extensions/explorations/situation-route.ts`): the existing
  `POST /api/kobble/explorations/situation` now takes the prototype's `key`
  too; for "own" it calls `switchTo`, for a world it starts the world as before.
- **The board** (`prototype-node.tsx`, `situation-view.ts`): no switch when
  `kind` is null or there is one situation; with "own" the highlighted
  situation is the prototype's own (`run.situation`). The frame is shown again
  on its page when the run is up again, as with Start over.
- **Doodle**: its turn prompt starts with a "Situations:" note (a world, its
  own demo, or none: `situationsNote` in `making-words.ts`); the coach guide's
  "The made-up world" section applies only when the note says so, and says
  what to do otherwise (`?state=`); the prototype guide's world sentence is
  conditional. Guide sizes: coach 1,445 words (limit 1,500), prototype 479
  (limit 480).
- **Docs**: `docs/reference/features/prototype-start-over.md` (how a product
  offers situations) and `prototypes.md` (the switch only when used); the
  explore skill's world section says the same.
- Tests: `worlds.test.ts` (no switch without situations, Doodle's note, "own"
  situations on the page, switching through the route runs reset with the
  situation, an unnamed situation refused), `prototype-start-over.test.ts`
  (the commands are told the situation, Start over keeps it),
  `company-situations.test.ts` (the schema), `situation-view.test.ts` (the
  page's rules).
- No migration: the new key is optional, nothing a company has to do by hand.
  A product that has no `world` loses a switch that did nothing.

## Checked

- The tests above pass, with the other explorations, prototype, dashboard and
  skills tests (403); type check and lint of what changed are clean.

## Refactor

Reviewed the diff against its callers: `ExplorationWorlds.kind()` is the one
place that decides which switch a product has (page, route, Doodle's note);
`own-situations.ts` holds the reading of `prototype.situations` for the mode
and the worlds; the route moved to its own file and the shared world test
setup to `world-factory.ts`, so `routes.ts`, `worlds.test.ts` and the
other files stay under their size limits. Nothing else worth changing; only a
comment on `spawnIn` now names the extra environment. No behaviour changed.

Later: Doodle's `world` and `change_world` tools are still offered for a
product without a world (they answer that there is none); they could be left
out of its tools then.

## Result (feature check)

Checked in the running page and server on the example company (Acme), once
as a person: the board of exploration X-1 with its two prototypes. Where the
demo project lacked a case, I changed its own throwaway copy (the product's
`world`, `prototype.situations` and a small stand-in start/reset script that
prints the situation it was started in) and put it back afterwards. Nothing
needed a key or an account.

### How to try it

- With a `world` in a product's `product.json` (Acme's Orders service): the
  board's prototypes show the **Situation** row; click another situation.
- Without a `world` and without `prototype.situations`: no row.
- With `prototype.situations` (key + name) and `prototype.reset` in
  `factory/factory.json`: the row lists them; click one and the prototype
  starts again through `reset`, told `FACTORY_SITUATION=<key>`.

### Journeys

1. **A person with a `world` product switches the situation.** Steps: open
   the exploration, click "A first visit" on prototype B. Happened: the
   switch call answered 200, the page's situation became `first-visit`, the
   highlighted button followed. Works as before. No console errors.
   ![the board with a world's switch](factory/runs/issue-500-board-x1.png)
   ![after switching](factory/runs/issue-500-world-switched.png)
2. **A product that uses no situations.** Steps: removed `world` from the
   product, reloaded the exploration. Happened: no Situation row on either
   prototype; the cards lay out properly without it; the page's `situations`
   is `{kind: null}`.
   ![no switch](factory/runs/issue-500-no-switch.png)
3. **A product with its own demo and `prototype.situations`.** Steps: with
   the three situations named, the prototype came up in "An ordinary day";
   clicked "A busy week" on B. Happened: the old process stopped, a new one
   came up on a new address showing "Situation: busy-week, 42 orders", the
   frame reloaded on its page, and the button stayed highlighted after
   reloading the whole page. Clicking "A first visit" on prototype A (not
   started yet) started it in that situation while B stayed in busy-week.
   ![B in busy week](factory/runs/issue-500-own-switching.png)
   ![A in first visit](factory/runs/issue-500-own-a-switched.png)
4. **Start over keeps the situation.** Steps: Start over on B in busy-week.
   Happened: it came up again as busy-week.
5. **A reset that fails.** Steps: made `reset` exit with an error, clicked
   "A first visit". Happened: the card shows "Doesn't start: seeding failed:
   no database" with Try again and Show more; with `reset` working again,
   Try again brought it up in first-visit.
   ![the failed switch](factory/runs/issue-500-own-failed.png)

The tests near the change pass (situation switch, worlds, start over, the
company file, the page's rules, the skills' guides: 23).

### Not checked

- Doodle's real answers (no AI service here): only its turn-prompt note and
  guide text were read, and the note is covered by `worlds.test.ts`.
- The two console errors on Home ("a button cannot be inside a button" in the
  Sprocket dock) are not from this branch.

### Fixed while checking

- The coach guide's "The made-up world" paragraph wrapped unevenly after the
  rewrite; rewrapped, same words.

### Later

- Doodle's `world` and `change_world` tools are still offered for a product
  without a world (see Refactor above).
- A situation's short description (`about`) exists for a world's situations
  but not for `prototype.situations` (key and name only); the board does not
  show it, so nothing is lost today.

## Learnings

Written to `docs/reference/lessons/doodles-guide-and-tools.md` (what a
product has is told at the turn, not claimed by the guide) and
`docs/reference/lessons/size-limits.md` (long prompt lines, sharing a test
file's set-up before it grows). The feature's reference is in
`docs/reference/features/prototype-start-over.md`.
