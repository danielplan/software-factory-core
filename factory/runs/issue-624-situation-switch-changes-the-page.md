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

## Result (feature check)

Checked by a second session in the running copy (Kobble's page and server),
on the demo exploration X-1 (two prototypes). Verdict: it holds up; the
card's four promises each worked as the plan says. What the demo could not
show is listed under "Not tried".

### Journeys

1. **A person opens an exploration whose prototype has not read the made-up
   world yet.** Steps: open Explorations, X-1, while prototype B was still
   starting. Happened: no situation switch on either prototype, as #507
   promised. No console errors from this change.
   ![B started, still no switch](factory/runs/issue-624-check-x1-started.png)
2. **A person switches the situation of a prototype that reads the world.**
   Steps: the running demo prototype asked for the world (its own polling,
   and one more read from the page), the row "State" with the three situations
   appeared on both prototypes; click "A first visit" on B. Happened: the
   world moved (`situation: first-visit`, version 1 to 2), the segment shows
   pressed, the board loaded again. The frame's address stays plain: B names no
   `?state=`, it follows the world. No failed requests (two `ERR_ABORTED`
   on `/api/items` are the frame reloading).
3. **A person switches a situation of a prototype that reads only `?state=`.**
   The demo has none, so the page's answer was a stand-in (the exploration's
   JSON altered in the browser: `reads: false`, B's `states` =
   `first-visit`, `long-values`, `none`; the situations got a fourth,
   `slow-load`, that B does not name). Happened: B's State row offered only
   "An everyday evening" and "A first visit" (the world's other two situations
   were left out); "Sample data" offered "normal" and "long values" ("none"
   left out); A, which names nothing, showed no switch. "A first visit" opened
   the frame at `…/?state=first-visit`, "An everyday evening" went back to the
   plain address, "long values" gave `?state=long-values`.
   ![B offers only what it names](factory/runs/issue-624-check-state-first-visit.png)
4. **The screens around it.** The Explorations list, the board's other cards
   and the Home page still load; the only console error left on them is a
   nested `<button>` warning in Sprocket's dock (`Meet Sprocket and the team`
   inside the "Ask anything" button), which this branch does not touch.

Tests run: `situation-view`, `general-states`, `situation-switch`,
`exploration-guide`, `general-world`: 51 pass.

### Not tried

- **No prototype on Kobble itself** (the card's "in an exploration on Kobble
  itself, each situation shows a visibly different page") and no prototype
  that really reads `?state=`: the demo's prototype is a stand-in app that
  only reads the world and shows one page. So "each situation visibly
  different" is checked only by its logic (what is offered, the address),
  not by screenshots of a page that changes.
- **Doodle looking at each situation** and dropping look-alikes is the guide's
  instruction (`exploration-world.md`), pinned by a test on the text; it needs
  a live Doodle session, which a check cannot start.
- The world-read note is in memory: after a factory restart the switch is
  hidden until a prototype polls again (already under "Later" above).

### Fixed while checking

Nothing.

### Later

- With "A first visit" picked through `?state=`, the "Sample data" row still
  shows "normal" as pressed: it only holds the other states, so this is right,
  but a person may read it as "the data is normal". Worth a look when the
  first real `?state=` prototype exists.

## Learnings recorded

- `docs/reference/lessons/prototype-states.md`: how to see the state row in the
  demo (one world fetch), and the switch-that-does-nothing lesson (earlier).
- `docs/reference/lessons/checking-the-core.md`: `prettier --write` on a folder
  touches unrelated files.
- Decision 0094 and `prototype-states.md` (feature page) written in the build.
- For the factory core: nothing company-specific in this card; both lessons
  hold for any company using the core, and are written without company names.
