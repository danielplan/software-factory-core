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

(nothing yet)

## Handoff

(nothing yet)

## Later (noticed, not built)

(nothing yet)
