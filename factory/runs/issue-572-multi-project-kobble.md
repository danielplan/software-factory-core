# Card #572: Multi-repo, multi-project Kobble

Card: https://github.com/danielplan/software-factory-core/issues/572

## Plan and checks (from the card, made concrete)

One Kobble process serves several projects (decision A on the card). Each
project keeps its own factory (signals, explorations, board, personas,
runner, prototypes, settings), in its own folder, as today.

Design chosen (cheap, keeps `startFactory` as the embedding API):

1. **The list of projects** (core, `packages/core/src/projects/`): a file on
   this computer outside any repository (`~/.software-factory/projects.json`;
   `SOFTWARE_FACTORY_HOME` moves it, for tests): each project's id, name,
   folder, colour. Repos fetched from a link live in
   `~/.software-factory/projects/<owner>-<repo>` (one standard folder).
2. **The hub** (server, `packages/server/src/hub/`): the software-factory
   command starts the hub. It starts each listed project's factory with
   `startFactory` on a free port of its own, answering only the hub
   (127.0.0.1, no page), and answers the one page and the one port itself.
   A request with `?project=<id>` (or the `x-kobble-project` header) is passed
   on, unchanged, to that project's factory, event stream included. Routes of
   the hub: `GET /api/projects` (name, colour, running, badges: cards being
   built, signals), `POST /api/projects/add` (folder or link), `start`,
   `stop`, `remove`.
3. **General** (set once on this computer): language and AI models are read
   from a computer-wide settings file instead of each project's personal
   file; Kobble's version and updates are the hub's (one `restartFactory`
   for all projects).
4. **The first project**: when the list is empty at start, the project the
   command starts in becomes the first project: nothing to do by hand.
5. **The page**: a picker under the project name (colour tile, name, badges,
   Start for a stopped project, Add project with folder or link), soft open
   animation, one-project and not-running states; every `/api/` request of
   the page carries the open project (per tab, kept in sessionStorage).
   Words in en/it/de.

Checks, at the cheapest level:

- unit tests: the list file (add, remove, rename, colour, unique ids, a link
  to a folder name), the first-project migration, general settings.
- server tests: two projects with different data, switching shows each one's
  own state; one project's builder file never touches the other; start/stop;
  upgrade test: today's single factory appears as the first project with its
  data intact.
- the dashboard: a unit test for the project-aware address; screenshots by
  hand of the picker states.

## Done

- Core: the list of projects (`packages/core/src/projects/`), general
  settings (`general: true` groups read and saved in Kobble's home folder;
  `adoptGeneralSettings` takes a project's old choice over once). Tests:
  `projects.test.ts`, `general-settings.test.ts`, the model, keeper and
  usage-log tests moved to the general home.
- Server: the hub (`packages/server/src/app/hub/`), `software-factory` starts
  it (`--headless` still one project alone), `runningParts` on
  `StartedFactory`, restart as a whole with `SOFTWARE_FACTORY_RESUME_PROJECTS`.
  Tests: `hub.test.ts` (11).
- Page: the picker, Add project (folder list or GitHub link), the gate for
  no project / stopped project, every request naming the project
  (`src/api/project.ts`), words in en/it/de, `project-address.test.ts`.
- Demo Kobble (`scripts/kobble-demo-server.mjs`) has three projects in a home
  folder of its own.
- Docs: `docs/reference/features/projects.md`, decision 0089, blueprints,
  README, factory-folder, settings pages.
- Screenshots: `factory/runs/issue-572-*.png` (picker open, Portal, Add
  project folder and refused link, not running, started setup).

## Decisions made while building

- Kobble's own routing: `?project=<id>` or `x-kobble-project`; no name means
  the first running project (old addresses and scripts keep working).
- Updates: each project keeps its own update session (the folder following
  main, the Kobble pin PR); a restart is the hub's, as a whole.
- Usage log on/off stays in `team.env` (the team's, shared by git); only its
  folder is general. The builder's model stays in the builder group (per
  project).
- No migration in `migrations.ts`: nothing in a company's repository changes;
  the first project and the general settings are made when Kobble starts.

## Handoff

Everything on the card's plan is built and checked except the full verify,
which the factory runs.

## Refactor review

Reviewed the hub (`app/hub/`), the list of projects and general settings in
core, `bin/command.ts` and the picker, against the plan and their callers.
The page already uses the kit's libraries (react-query, Radix popover); the
hub's folders, proxy and badges each have one job; nothing else to split.
Changed, no new behaviour:

- `hub.ts`: the project a request names is read once; the theme case is one
  function. A project whose factory stopped between the lookup and the theme
  fetch rejected inside `void answer(...)` (an unhandled rejection that could
  end the process); it now answers an empty look, like a project not running.
- `bin/command.ts`: the project count is read once.

Checked: `hub.test.ts` (10), eslint on the hub and command, `tsc --noEmit`.

## Later (noticed, not built)

- `renameProject` (core, `projects.ts`) has no caller yet: the picker cannot
  rename a project. Keep it for that, or drop it.

- A phone that scans a prototype's code reaches the project's own port,
  which only this computer reaches (the hub does not pass the phone route).
- The signals' "fixing" set (`extensions/signals/actions.ts`) is by signal
  id only, so two projects fixing the same id at once wait for each other.
- The wordmark in setup still shows the folder's name, not the project's.
- Stop is only an API button (`POST /api/projects/stop`), the picker has no
  Stop yet.
- `packages/server/src/extensions/factory/builder/jobs.ts` is 301 lines
  (eslint max-lines 300) on this branch's main already.

## Result (check-feature)

Checked once in the running demo Kobble (three projects: Acme, Portal, Notes
stopped), against the prototype `proto/X-26-a` (a picker under the project name
with colour, badges, "Not running" and "Add a project") and the card.

### What was built, how to try it

A picker under the project name lists the projects (colour tile, name, cards
building and signals as small badges, "Start" on a stopped one, "Add project").
Switching sends every request with `?project=<id>` (kept per tab). Add project
takes a folder (with a folder browser and a path field) or a GitHub link.
Try: open Kobble, click the project name, pick Portal, reload, pick Notes and
press Start, then Add project.

### Journeys

1. **A person wants to switch between two running projects.** Steps: open
   Kobble (Acme), open the picker, pick Portal, open Signals, reload.
   Happened: the sidebar, title and counts turned to Portal (its board shows
   4 to build, Acme 9); every request named `?project=portal`; after the
   reload Portal was still open. ![picker](factory/runs/issue-572-check-picker.png)
   ![Portal](factory/runs/issue-572-check-portal.png)
2. **A person wants to open a project that is not running.** Steps: picker,
   Notes, Start. Happened: "Notes is not running" with Start, then the setup
   of that folder opened with Notes in the picker. The wordmark above the
   picker shows the folder's name (known, in Later).
   ![not running](factory/runs/issue-572-check-notes.png)
   ![started](factory/runs/issue-572-check-notes-started.png)
3. **A person wants to add a project from a link, wrongly.** Steps: Add
   project, A GitHub link, type "not a link", Fetch and add. Happened: the
   dialog stays open with "That is not a link to a GitHub repository." (409,
   expected). ![bad link](factory/runs/issue-572-check-link-bad.png)
4. **A person wants to add a folder.** Steps: Add project, A folder on this
   computer, typed the path of an empty folder, Use this folder. Happened:
   the project joined the list and its setup ("What do you want to build?")
   opened. ![added](factory/runs/issue-572-check-added.png)
   Problem found here: see "Fixed while checking".
5. **In reach, not in the card: Settings, AI models.** Looked at on Acme: it
   says "Set once on this computer: the same for every project."; the
   builder's model stays in the builder group. Not compared with main (no
   picture of main).
   ![models](factory/runs/issue-572-check-models.png)

Not clicked: a GitHub link that really fetches (needs the network and an
account), the one-project state, a phone's width, the Italian and German
words (read in the catalogue only), two tabs on two projects at once, and
two builders running at once (covered by the hub tests, not clicked).

### Fixed while checking

- Add project: the red message of a refused link stayed when changing to the
  folder tab (and when the dialog was closed and opened again), where it did
  not belong. It is now cleared on both (`add-project.tsx`). Checked with
  eslint, `tsc` and the hub tests; not looked at again in the browser,
  because the demo server stopped answering (below).

### Could not look at again, and noticed

- **The demo server stopped answering** about 20 seconds after the folder
  project `check-project` was added (every `/api/projects` returned 500 and
  then the page said "The factory did not answer"; port 20099 had no
  process). I did not see an error and could not restart it, so the cause is
  unknown: it may be the new project's start, or the demo ending. The builder
  or the factory's checks should try "add a folder, wait a minute, open the
  picker" once, and check that a project's factory that fails or exits never
  takes the hub down (`ProjectsHost`, `app/hub/`).
- The console shows a React "button inside a button" error from Sprocket's
  ask bar (`Face` inside a button); this branch does not touch it, so it
  predates the card.
- `~/.software-factory/general/settings/factory.env` exists on this computer
  from before my tests ran; I did not create it on purpose.

Knowledge base: the traps of this card are in `docs/reference/lessons/several-projects.md`; the feature page `docs/reference/features/projects.md` and decision 0089 were written while building.
