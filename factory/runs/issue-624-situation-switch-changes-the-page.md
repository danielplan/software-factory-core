# Card #624: The situation switch on a prototype changes nothing on the page

Card: https://github.com/danielplan/software-factory-core/issues/624

## Plan (from the card)

- One way in: picking a situation also opens the prototype at `?state=<situation>`.
  Doodle's guide: a prototype shows its situations from the world or `?state=`.
- Doodle opens each situation after registering them, compares screenshots with
  the everyday one; a look-alike is fixed or dropped, never offered.
- Fewer options: only the situations the change handles, not the six general
  ones by default.
- Hidden when it cannot work: a prototype that reads neither the world nor
  `?state=` shows no switch.

## Decisions

- Reads the world = a prototype fetched `GET /api/kobble/world/<id>` since the
  factory started (`ExplorationWorlds.noteRead`, in memory; polling rebuilds it).
- Reads `?state=` = the situation key is in the prototype's `states` (what Doodle
  names when it builds); the first situation is the page's default (no `?state=`).
- The state row shows only states that are not already a situation.
- Fewer options: `make_world` gets `offer` (general states to offer beside the
  everyday one; none by default); a blank world offers only the everyday one;
  new tool `drop_state`.

## Done

(see below as the work goes)
