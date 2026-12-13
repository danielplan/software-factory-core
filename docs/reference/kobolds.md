# The kobolds

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: which kobolds are there, what does each do, which extension brings it, and where are its guide and tools?

A kobold is Claude Code running on this computer with a guide and tools of
its own. Each is brought by an extension (`brings.kobolds`), except Sprocket,
which is the core's. Their names, hats and colours are in
`packages/dashboard/src/lib/kobolds.ts`; how they are drawn is in
[the design system](design-system.md#faces).

| Name     | Job                                                                          | Id         | Brought by   | Hat             | Guide or skill                                                                                             | Its tools                                                                                                                                                                                                            |
| -------- | ---------------------------------------------------------------------------- | ---------- | ------------ | --------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sprocket | the guide, at the bottom of every page                                       | `support`  | the core     | blue floppy cap | `packages/skills/guides/support-kobold.md`                                                                 | `go_to`, `factory_health`, the page's buttons and the hand-offs plugged in                                                                                                                                           |
| Doodle   | the explorer, on an exploration's whiteboard, who also builds its prototypes | `explorer` | Explorations | beret           | `packages/skills/guides/exploration-coach.md` and `show-what-you-get.md`; for a build, the `explore` skill | the board's tools (`packages/server/src/extensions/explorations/board-tools.ts`) and a browser to try the prototypes; in a build, `look_at_prototype` (`packages/server/src/extensions/explorations/maker-tools.ts`) |
| Expert   | speaks up in an exploration's chat when it matters                           | —          | Explorations | round glasses   | `packages/skills/guides/expert.md`                                                                         | while it looks: none, it reads (`expert.ts`); on Do it: the board's tools and `change_prototype` (`expert-tools.ts`)                                                                                                 |
| Bolt     | the builder, who builds the cards in To do                                   | `builder`  | Factory      | trucker cap     | the factory skill's `board.md`                                                                             | the project's own, in a copy of its own                                                                                                                                                                              |
| Mimic    | the tester, who lives a few days in the app as a persona                     | `tester`   | Testing      | cap             | the `persona-test` skill                                                                                   | a browser (Playwright's MCP server)                                                                                                                                                                                  |
| Sieve    | the sorter of what comes in                                                  | `sorter`   | Signals      | headphones      | `packages/skills/guides/sorter.md`                                                                         | none: it reads, read-only (`packages/server/src/extensions/signals/sorter.ts`)                                                                                                                                       |

The skills are in `packages/skills/skills/`. A team can give its factory's
kobold its own name; Sprocket then carries it (`packages/dashboard/src/lib/brand.ts`).

## Meeting them on the page

People meet the team without asking who is who
(`packages/dashboard/src/components/meet/`):

- **A name tag where a kobold works**: its face, "Doodle · Explorer"
  and under it, in grey, what it does and what that means for you ("Making
  variant A to try · about 2 min · nothing to do until it's ready"). Doodle's
  is on a prototype card being made, Bolt's on a Factory card being built,
  Mimic's on a test's page. Sieve's is the top row of the Signals list,
  and its line above the things it found. Doodle's chat
  header and Sprocket's bar show a face with name and role always written.
  Bolt has none on the Factory board: a card being built shows only its
  Building mark and light, and the page's header says "Building 1 card".
- **The kobolds' faces** at the foot of the sidebar, pinned above "Open on
  your iPad" under a thin line (on a phone too): one row of faces in the
  team's order, nearly touching. A working face breathes with a small green dot; a resting one
  is calm and a little faded. Pointing at a face (or focusing it) shows,
  and a screen reader hears, "Bolt · Building #9001" or "Mimic · Resting".
  Under them a quiet line says "2 at work" or "All resting". These words
  name the job, never its steps, so they change only when a kobold starts or
  stops a job (`calmJobs` in `meet-view.ts`), not with each step the live
  lines report.
- **The panel**: any face or tag opens it, the
  kobold you came from lit. Sprocket is on top; below are Sieve, Doodle,
  Bolt and Mimic. A kobold at work moves in its own way and says what
  it does now; a resting one sleeps. Clicking one opens its card: its job,
  where it works (a link) and what it did last. Nothing moves when the
  computer asks for calm.

Each extension says what its kobolds do through its page module's `Watch`
(`packages/dashboard/src/lib/page-module.ts`): a component that draws
nothing and reports a live line and what it did last
(`packages/dashboard/src/lib/meet.ts`). The frame adds what it knows itself
(Sprocket, Doodle, Bolt) and shows it everywhere, so no extension reaches
into another. How the lines are worded is in
`packages/dashboard/src/lib/meet-view.ts`. The Expert is a member of each
exploration's chat, so Doodle names it "the Expert" to the team (its guide,
`exploration-coach.md`). The Expert has no
place in the sidebar: it lives only in the chat, its face drawn there
(`packages/dashboard/src/extensions/explorations/expert/`).

## What each may do

- **Sprocket** reads the project and changes no file. It hands work on,
  never does a kobold's work itself, and changes things only by pressing
  the page's buttons, after a yes for those hard to undo
  ([decision 0073](../decisions/0073-sprocket-presses-the-buttons.md)).
- **Doodle** changes only its exploration's board, and builds the prototype
  itself. It thinks first and draws one living picture
  ([decision 0005](../decisions/0005-whiteboard-not-pipeline.md)). A build
  is a separate run of Doodle's, with write rights only in the prototype's
  own copy of the code, on its branch
  ([decision 0077](../decisions/0077-doodle-builds-the-prototypes-itself.md)).
- **The Expert** reads and changes nothing: it looks read-only and posts at
  most one point per moment in the chat; the team decides what happens to
  it. Teaching stays with Doodle
  ([decision 0025](../decisions/0025-one-expert-in-the-group-chat.md)).
- **Bolt** works in its own copies (`<project>-factory-copies/`), on the
  card's branch, and pushes only work whose checks pass
  ([decision 0007](../decisions/0007-push-only-passing-work.md)). It never
  merges.
- **Mimic** uses the app only through a browser, on this computer, never the
  live app.
- **Sieve** goes through the new signals when the team presses Go through
  them: things that one change answers, each to hand off (with Bolt's plan
  made first, or added to an open card that is the same), explore first
  (the question to decide) or keep for later, the most urgent first. It
  only suggests; a person decides, thing by thing
  ([decision 0052](../decisions/0052-sieve-goes-through-them-when-asked.md)).
  It is shown at work only while it goes through them; otherwise its card
  says how many new signals wait for you. It also matches the feedback
  board's posts to personas.

## Without a face

Some kobold runs have no face: the setup coach
(`packages/skills/guides/setup-coach.md`), the spec writer that writes the
hand-off card (`packages/skills/guides/handoff-spec.md`), Bolt's quick look
before Fix makes a card (`packages/skills/guides/fix-plan.md`), the analyst that
turns a test's diary into signals, and the judge that suggests a release's
number. There is no
planner ([decision 0002](../decisions/0002-no-planning-stage.md)).

## The models

Settings › AI models chooses which model does which job: one for talking
with the team, a faster one for making prototypes, and one for the builder.
The talking kobolds think before they answer (Thinking before talking). Doodle's builds think less (Thinking before making, medium by default).
