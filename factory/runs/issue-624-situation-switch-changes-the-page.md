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

- Server (earlier session): `offer` on `make_world`, `drop_state`, `reads` on
  the page's situations (`worlds.noteRead`), blank world has only everyday.
- Dashboard: `situation-view.ts` (`offered`, `otherStates`, `stateOf`); the
  state row offers only the situations the page shows; picking one opens the
  page at `?state=<key>` when it names it; the sample-data row keeps the
  other states. Tests: `packages/dashboard/test/situation-view.test.ts`.
- Doodle's guide (`exploration-world.md`): one way in, `offer`, look at each
  state against the everyday one, `drop_state`; pinned in
  `exploration-guide.test.ts`. Step words for `make_world`, `add_state`,
  `drop_state` in en/it/de.
- Server tests updated and added for `offer`, `drop_state`, `reads`.
- Docs: `prototype-states.md`, `prototype-start-over.md`, a lesson, decision 0094.

## Looked at in the browser

- X-1 (demo): no prototype read the world yet, so no switch:
  ![no switch](factory/runs/issue-624-no-switch.png)
- After a prototype fetched the world, the three situations show:
  ![the switch](factory/runs/issue-624-switch-shown.png)
- Picking "A first visit" moves the world (`current: first-visit`, `switches: 1`):
  ![picked](factory/runs/issue-624-picked.png)

## Not done / not tried

- No real prototype that reads `?state=` was run end to end (the demo has
  none with a situation key among its states); `stateOf` and `offered` are
  unit tested, and the frame's address already carried `?state=`.
- Doodle looking at each state is guidance in its guide, not a check.
- The factory's full verify is left to the factory.

## Refactor review

Reviewed the diff against its callers (`PrototypeNode` → `Situations`, `States`,
`situation-view.ts`; `worlds.ts` / `world-tools.ts` on the server). Files are
within the size limits (worlds.ts 294, world-tools.ts 236 lines).

- Changed: the "States: none" filter was in both `PrototypeNode` and `States`;
  it now lives only in the node (one caller). Re-wrapped the header comment of
  `world-tools.ts`. No behaviour change.
- Left alone: `makeWorld`'s default `offer = []` against `generalStates`'s
  "undefined = all" is a trap, but both are commented and tested
  (`general-states.test.ts`), and `generalStates`'s own tests use the default.
- Later: the world-read note is in memory, so after a factory restart the row is
  hidden until a prototype polls again; keeping it in the exploration's files
  would make it survive a restart, if that ever matters.
