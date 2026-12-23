# Projects

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does one Kobble serve several projects, and what is shared and what is private?

One Kobble serves every project on this computer's list: one page, one
address (4300 by default) and a picker under the project's name
([decision 0089](../../decisions/0089-one-kobble-serves-several-projects.md)).
A project is a repository with its own factory. No card spans repositories.
What else is in [the sidebar](sidebar.md) has its own page.

## The picker

Under the project's name the page shows the open project (a colour tile and
its name). It opens a list of every project with small numbers (cards the
builder is working on, new signals), a **Start** for a project that is
stopped, and **Add project** at the end. The list opens softly; choosing a
project opens its Home, with its own signals, explorations, board, personas
and runner. Each tab keeps its own open project (so two tabs can show two
projects), and a tab remembers it.

States: one project (the picker lists it and Add project); a project not
running (its screen says so, with Start; one that could not start says why in
plain words); a folder without a factory (starting it starts setting one up
there); no project at all (the page asks for the first).

**Add project** takes a folder already on this computer (a list of its
folders, a path that can be written, a repository or a folder with a factory
says so) or a GitHub link: Kobble fetches the repository with `git clone`
into `~/.software-factory/projects/<owner>-<repository>` and adds it. A
repository without a factory starts setup there. A link that is no GitHub
repository, or a clone that fails, says so.

## What is shared and what is private

| General: set once on this computer            | Private: each project's own                                  |
| --------------------------------------------- | ------------------------------------------------------------ |
| AI models (no per-project override)           | Signals, explorations, board, personas and tests             |
| Language                                      | Runner (builder) and prototypes                              |
| Kobble's version and its restart on an update | Code host, tracker and tokens                                |
| How many prototypes stay running, updating by | Kits, design pages, git hooks, product commands and keys     |
| itself, where the usage log is kept           | The Expert's house rules, Sprocket's chat history            |
| The list of projects, the picker              | Who is on the team, whether the usage log is on (`team.env`) |

A general settings group is marked `general` (`settingGroupSchema`): its file
is in Kobble's home folder (`general/settings/…`), not in the project's
factory, and its Settings card says so. A project's own old choice is taken
over once when the project first starts, for what the general file does not
set yet (`adoptGeneralSettings`); the first project to come brings its
choices, later ones never change them.

## How it works

- **The list** (`packages/core/src/projects/`): `projects.json` in Kobble's
  home folder (`SOFTWARE_FACTORY_HOME` moves it, as the tests do), each
  project's id, name (its company's, else its folder's), folder, colour and
  whether it was stopped. A folder is on it once.
- **The hub** (`packages/server/src/app/hub/`): `startHub` puts the project the
  command was started in on the list (the first project, when it was empty:
  nothing to do by hand), starts a factory for each project that was not
  stopped (`startFactory`, port 0, this computer only), and answers the page,
  `GET /api/projects`, `GET /api/projects/folders` and the buttons `add`,
  `start`, `stop` and `remove` (taking a project off the list leaves its
  folder alone). Every other request carries `?project=<id>` (or the
  `x-kobble-project` header) and goes to that project's factory unchanged,
  an event stream and the theme (`/theme.css`, with its files' addresses
  naming the project) included. The same rules decide who may reach it and who
  may press a button as before (`reach.ts`, `presser.ts`); the app API and
  the owner's token only answer this computer. The hub's own buttons (`add`,
  `start`, `stop`, `remove`) follow `presser.ts` too, the owner token
  included: the token is the one kept in the factory of the project the
  command was started in (`software-factory owner-token` there).
- **Tidying** (`packages/server/src/app/hub/tidy-projects.ts`): the hub
  also tidies the copies of every project on its list and of every project
  whose factory ran on this computer (`factories.json`, which a factory
  writes in the home folder), once an hour, while that project's factory is
  closed ([room on the disk](disk-room.md)).
- **A restart** (an update on a new Kobble) starts the hub again with every
  project's running parts (`SOFTWARE_FACTORY_RESUME_PROJECTS`).
- **The page** (`packages/dashboard/src/api/project.ts`,
  `src/components/projects/`, `src/app/project-gate.tsx`): every request
  names the open project; switching clears what was read for the last one.
- A server that is not a hub (`--headless`, an embedding app) has no list,
  and the page works as before.

## Checked

`hub.test.ts` (the first project from today's factory; two projects with
different signals; stop and start; a folder without a factory; a link;
private and general settings; the folder list; each project's look; the
stream), `projects.test.ts` and `general-settings.test.ts` in the core,
`project-address.test.ts` in the page; the picker, its Add project dialog and
the stopped project by eye
(`factory/runs/issue-572-*.png`).

## Open

- A phone that opens a prototype's link reaches the project's own port, which
  only this computer reaches.
- The builder's model has its own group and stays per project for now.
- Two projects that fix a signal with the same id at once wait for each other.
