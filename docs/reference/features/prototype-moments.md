# The states of a prototype

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what are a prototype's states, how does the team open each one, and when do sets of made-up data show beside them?

## What it does

A state is **a moment in using the feature that looks or behaves
differently**: the screen you are on, who you are there, what has just
happened. Data is only sometimes part of it
([decision 0102](../../decisions/0102-a-prototypes-states-are-the-moments-of-the-feature.md)).
A dark-mode button's states are First screen light, First screen dark, Look
menu open, Quick questions, Chat, Settings Appearance; no number of orders
changes it.

- **Doodle lists them** from the idea and the plan, in the team's words,
  usually 3 to 7, with the `prototype` tool's `states` action: `moments`, each
  a `name` and `opens`, an address in the running prototype
  (`/start?as=draft&state=dark`); the first is how it opens. They are kept on
  the prototype and with every version (`moments.ts`, `prototype-fields.ts`),
  so going back brings them back.
- **One row, "State", on the prototype's frame**: one click on a moment opens
  its address in the running prototype, at once; nothing restarts and no data
  is made again (`state-row.ts`, `prototype-state-row.tsx`).
- **The row says what is true.** The state marked is the one the prototype is
  in. A data set picked shows that it loads (a spinner on its segment) while
  the prototype starts again for it, and the state that was on stays marked
  until it is there; the card says what is made ("Making the data for “A busy
  week”") in place of the start command's lines. The state already on does
  nothing when picked (Start over is there to start again; a moment picked
  again only opens its address again). A data set the prototype's own copy of
  the code does not know (an older branch) is not offered (`knows` on the run,
  `dataOffered` in `state-row.ts`). After a restart of the factory the row shows
  the state the prototype is in, which is kept
  ([start over and the setup](prototype-start-over.md)). The row is in the
  [Bigger view](prototype-bigger.md) too.
- **Doodle builds the way in**, in the prototype only (reads `?state=`, skips
  a redirect, sets the look, fills in an answer); it never goes to the builder
  as product code. The builder takes the list as what to build and check
  (the screens pages of `build` and `try-it`).
- **Sets of data are not states by default.** The project's own situations
  (`prototype.situations`) and the general ones (empty, busy, long values …)
  show, after the moments in the same row, only when Doodle names them in
  `data` of the `states` action (kept as the prototype's `states`) because the
  feature looks different with them, as a list or a dashboard does. This
  holds for a project with its own demo too. The page's own start (the first
  situation) comes with them, and one set alone is no choice. A set opens on
  the first moment's page, where the feature is (a list on `/orders`, not the
  home page), with the situation asked of it (`openedAt` in `state-row.ts`).
- **A moment opens the same way every time, data too.** It is saved with the
  data set it was made with (`data` on the moment: the key Doodle gave, or the
  one the prototype shows when the states are set, `withMoments`). Picking a
  moment while another data set shows brings its data back first, as a data
  set's pick does (`dataBroughtBy` in `state-row.ts`), only when the feature
  offers that data set; the factory's check does the same before it opens each
  state and again before it opens the first once more (`moment-data.ts`,
  `state-check.ts`). A data set a moment already opens with is not offered a
  second time in the row: two entries that show the same page are one
  (`stateEntries`).
- **The factory opens every state** before a prototype is called ready
  (`state-check.ts`): each address in a fresh browser, one picture of each, and
  the first again after the others. Doodle reads the pictures with the `prototype`
  tool's `check` action, and the factory runs the same check when its turn ends
  (`states-held.ts`). A state that does not open, two that look the same, or a
  first that opens another way the second time is refused, naming it; Doodle
  is sent back with it as its next turn, twice at most, and then the prototype
  says on its card what is not right. With no browser, nothing is refused.
  The pictures are taken with motion held still (reduced motion, CSS
  animations off, `usage-pictures.ts`), so nobody changes a page for them; the
  guides keep check-only changes out of the prototype and the build.
- **Each screen the plan names has a state or a reason**: Doodle gives
  `screens` and each has a moment (`screen`) or an entry in `leftOut` (`screen`
  and `why`, shown under the State row). The `states` action is refused, naming
  the ones missing (`moments.ts`).
- **Doodle switches a data set with the `situation` action**, as the frame's
  switch does (`switchSituation` in `situation-route.ts`), never by running the
  project's reset command.
- A prototype made before keeps working: a state named only by `?state=` is a
  moment at that address, and the data sets it names are offered.

## Where it lives

The frame's row: `packages/dashboard/src/extensions/explorations/board/prototype-state-row.tsx`,
`state-row.ts` (what it offers), `shown-url.ts` (the address it opens) and
`situation-view.ts`; the moments: `packages/server/src/extensions/explorations/moments.ts`
and the `prototype` tool's `states` action; the data sets they sit beside:
[made-up worlds](prototype-states.md); Doodle's guide:
`packages/skills/guides/exploration-states.md`; the check:
`state-check.ts` (what it sees) and `states-held.ts` (when it runs and how
often Doodle is sent back).

## Checked and not checked

Checked by tests: what the row offers (`state-row.test.ts`), the address a
moment opens (`shown-url.test.ts`), the moments Doodle sets, the screens
left out and the versions that keep them (`prototype-moments.test.ts`), what
the check sees (`state-check.test.ts`), when a prototype is ready and Doodle
is sent back (`prototype-states-ready.test.ts`, `doodle-sent-back.test.ts`),
the guides (`exploration-states-guide.test.ts`), and what is marked, loading
and asked while a state is made (`state-row.test.ts`). Not checked by a test: that a real
Doodle lists, builds and opens the right moments, tried with the live Doodle
on the example project (see the card's run).
