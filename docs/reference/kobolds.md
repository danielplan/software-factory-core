# The kobolds

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: which kobolds are there, what does each do, which extension brings it, and where are its guide and tools?

A kobold is Claude Code running on this computer with a guide and tools of
its own. Each is brought by an extension (`brings.kobolds`), except Sprocket,
which is the core's. Their names, hats and colours are in
`packages/dashboard/src/lib/kobolds.ts`; how they are drawn is in
[faces](ui/components/face.md).

| Name     | Job                                                                 | Id         | Brought by   | Hat             | Guide or skill                     | Its tools                                                                                                           |
| -------- | ------------------------------------------------------------------- | ---------- | ------------ | --------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Sprocket | the guide, at the bottom of every page                              | `support`  | the core     | blue floppy cap | `packages/skills/sprocket/`        | `go_to`, `factory_health`, the page's buttons and the hand-offs plugged in                                          |
| Doodle   | the explorer, on an exploration's whiteboard, who also runs the app | `explorer` | Explorations | beret           | `packages/skills/doodle/`          | the board's tools (`packages/server/src/extensions/explorations/board-tools.ts`), `run_app` and a browser to try it |
| Expert   | reads along and the plan, asks what would go wrong                  | —          | Explorations | round glasses   | `packages/skills/guides/expert.md` | none: it only reads (`expert.ts`); Doodle asks what it finds                                                        |
| Bolt     | the builder, who builds the cards in To do                          | `builder`  | Factory      | trucker cap     | the `build` pages                  | the project's own, in a copy of its own                                                                             |
| Mimic    | the tester: tries what Bolt built, and lives days as a persona      | `tester`   | Testing      | cap             | `try-it`, `persona-test`           | a browser (Playwright's MCP server)                                                                                 |
| Parcel   | packs releases                                                      | `releaser` | Releases     | courier cap     | `judge.ts`                         | none                                                                                                                |
| Sieve    | the sorter of what comes in                                         | `sorter`   | Signals      | headphones      | `packages/skills/sieve/`           | its own tickets tools (`packages/server/src/extensions/signals/sieve-mcp.ts`)                                       |

The skills are listed in [the skills](skills.md). A team can give its factory's
kobold its own name; Sprocket then carries it (`packages/dashboard/src/lib/brand.ts`).

## Meeting them on the page

People meet the team without asking who is who
(`packages/dashboard/src/components/meet/`):

- **A name tag where a kobold works**: its face, its name and role, and
  under it, in grey, what it does and what that means for you. Mimic's on a test's page. Sieve's is the top row of the Signals list,
  and its line above the things it found. Doodle's chat
  header and Sprocket's bar show a face with name and role always written.
  Bolt's face is in the builder pill in the Factory's header ("Building 1
  card") and over a card's live trace; a board card this computer is
  building shows him hammering, saying what he does.
- **The kobolds' faces** at the foot of the sidebar, pinned above "Open on
  your iPad" under a thin line (on a phone too): one row of faces in the
  team's order, nearly touching, always there. A working face has a small still green dot; a resting one
  is a little faded. Neither moves. Pointing at a face (or focusing it) shows,
  and a screen reader hears, "Bolt: Building #9001" or "Mimic: Resting".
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
`doodle/SKILL.md`). The Expert has no
place in the sidebar: it lives only in the chat, its face drawn there
(`packages/dashboard/src/extensions/explorations/expert/`).

## What each may do

- **Sprocket** reads the project and changes no file. It hands work on,
  never does a kobold's work itself, and changes things only by pressing
  the page's buttons, after a yes for those hard to undo
  ([decision 0073](../decisions/0073-sprocket-presses-the-buttons.md)).
- **Doodle** changes its exploration's board, and in its own copy of the code,
  on its own branch, works like any coding agent: every command runs unjudged,
  it waits for long work, and it has the internet
  ([decision 1198](../decisions/1198-doodle-works-in-its-copy-like-any-coding-agent.md)).
  Four things stay impossible, held by the computer: a push or GitHub write,
  reading `.env` files or test keys, changing the real project, and an app it
  starts reaching outside as no prototype may. Those refusals are not filed;
  any other is Kobble's bug, filed as a signal once. On macOS, Windows and Linux
  without `bubblewrap`, it runs only the build's commands, as before.
  Content the product makes comes from made-up data, setup or AI, never
  fixed text. It thinks first and draws one living picture
  ([decision 0005](../decisions/0005-whiteboard-not-pipeline.md)).
- **The Expert** reads and changes nothing: it looks read-only and keeps what
  it finds; Doodle asks a real choice in its name, one at a time, and the team
  decides
  ([decision 1177](../decisions/1177-the-expert-asks-one-question-at-a-time.md)).
  Teaching stays with Doodle
  ([decision 0025](../decisions/0025-one-expert-in-the-group-chat.md)).
- **Bolt** works in its own copies (`<project>-factory-copies/`), on the
  card's branch, and pushes only work whose checks pass
  ([decision 0007](../decisions/0007-push-only-passing-work.md)). It never
  merges.
- **Mimic** has two jobs: it tries what Bolt built
  ([the step](features/factory/checks/feature-check.md)) and lives a persona's days in
  Testing ([testing](features/testing/testing.md)), on this computer only.
- **Sieve** turns what waits into tickets when the team presses Go through
  them: groups, what each should make true and why, and how it leaves (hand
  off, yes do it, or explore), never how to build it; it takes each thing said
  out of interviews. It only suggests; a person decides
  ([decision 0052](../decisions/0052-sieve-goes-through-them-when-asked.md)).
  It is shown at work only while it goes through them; otherwise its card
  says how much waits for you on Signals. It also matches the feedback
  board's posts to personas ([Sieve](features/signals/sieve.md)).

## Without a face

Some kobold runs have no face: the setup coach
(`packages/skills/guides/setup-coach.md`), the spec writer that writes the
hand-off card (`packages/skills/guides/handoff-spec.md`), the analyst that
turns a test's diary into signals, and the judge that suggests a release's
number. There is no
planner ([decision 0002](../decisions/0002-no-planning-stage.md)).

## The models

Settings › AI models gives Sprocket, Doodle, Bolt, Mimic and Sieve
model tiles for Claude Code or Codex. Choose a listed model or the provider's
default. Sign in with `claude auth login` or `codex login`; Kobble uses these
accounts, with no API keys. Doodle's choice covers exploration and
prototypes.
