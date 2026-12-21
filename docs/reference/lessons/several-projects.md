# Several projects in one Kobble

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps came with one Kobble serving several projects?

How it works is on [the projects page](../features/projects.md); these are
the traps met building it ([card 572](../../../factory/runs/issue-572-multi-project-kobble.md)).

- **A general setting is read through its group, never by file.** A group
  marked `general: true` lives in Kobble's home folder; `readGroup` and
  `saveGroup` know that, `readSettings(root, file)` reads the project's own
  file and silently misses it. Keep: a reader of a setting that is set once
  on this computer goes through the group, and a new general group is also
  added to the hub's list of what a project's old choice is taken over from
  (`GENERAL` in `packages/server/src/app/hub/routes.ts`).
- **A test never touches the computer's Kobble home.** The list of projects
  and the general settings sit outside any repository, so a test that forgot
  to move them would read or change the owner's. Keep: `scripts/test-setup.mjs`
  gives each test run a home of its own (`SOFTWARE_FACTORY_HOME`); a test that
  needs a second home makes a folder of its own, and the demo Kobble
  (`scripts/kobble-demo-server.mjs`) keeps its three projects in one too.
- **A request handler of the hub must not reject.** The hub answers with
  `void answer(…)`, so a failed `fetch` to a project that stopped a moment
  before became an unhandled rejection that could end the process for every
  project. Keep: whatever the hub asks of a project's factory (theme, badges,
  proxied requests) catches its own failure and answers with a plain
  message.
- **Every address of the factory names the project.** A stream of changes
  and a picture cannot send a header, so the project is in the address
  (`?project=<id>`); a new place that builds an `/api/` or theme address from
  a string leaves the open project out and shows another project's data.
  Keep: build it through `inProject` (`packages/dashboard/src/api/project.ts`).
- **Words a refused action left stay on a dialog.** The Add project dialog
  kept a refused link's red message after the way changed to a folder, and
  after closing and opening it again. Keep: a dialog clears its message when
  what it is about changes, and when it closes.
- **Uncertain, seen once:** in the feature check the demo Kobble stopped
  answering about 20 seconds after a folder project was added, and the cause
  was not found (it may have been the demo ending). Whoever touches
  `ProjectsHost` tries "add a folder, wait a minute, open the picker", and
  checks that a project that fails or exits never takes the hub down.
- **The hub's buttons take one owner token: the first project's.** The hub
  has no token of its own; `ownerReach` (`packages/server/src/app/hub/hub.ts`)
  reads the owner token from the factory of the project the command was
  started in, else the first on the list. The token of a project added later
  presses that project's own buttons, not the hub's (`add`, `start`, `stop`,
  `remove`). Keep: say so when telling an assistant which token to use
  (`software-factory owner-token` in the first project's folder); a new hub
  button needs nothing more, `answerRoute` asks `mayPress` for every POST
  (run [issue-592](../../../factory/runs/issue-592-owner-token-hub.md)).
- **A hub test that fails before `stop()` can hang a bare `node --test`.** The
  hub's server and its projects' factories keep the process alive, so one
  failed assertion once left the run waiting until the shell's 10 minutes ran
  out, with no failure shown. Keep: run one test file with
  `npm run test:file -- <file>`, which ends the run even when something is
  left open.
