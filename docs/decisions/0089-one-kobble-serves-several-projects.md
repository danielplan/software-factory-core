---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# One Kobble serves several projects, each kept in its own folder

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

One Kobble was one project: one repository, one factory, one board, one set
of signals. A team (or one person) with several products in separate
repositories ran several Kobbles, each on its own address, and opened the
others' pages by hand. The factory that works on Kobble itself was a project
like any other, but the Kobble the team used was the very folder a card
changed.

## Considered Options

- **One Kobble serves all projects**: one page, one address, a picker; each
  project's factory runs inside it.
- **One Kobble per project, linked**: today's, with a link to the others.
- **A launcher starts them for you**: still one Kobble per project, started
  on demand.

## Decision Outcome

Chosen: one Kobble serves all projects.

- **The list of projects** is kept on this computer, outside any repository
  (`projects.json` in Kobble's home folder, `~/.software-factory`): each
  project's name, folder and colour. A repository fetched from a link is kept
  in the `projects/` folder there.
- **Each project is a factory of its own**, started as an app that embeds
  one project starts it (`startFactory`), inside the same process on a port
  only the hub reaches. Its signals, explorations, board, personas, runner,
  prototypes, code host, tracker and tokens, kits, design pages, git hooks,
  product commands and keys, the Expert's house rules, Sprocket's chat history
  and who is on the team stay in its own folder, as before. All runners work
  at the same time, independently.
- **The hub** answers the one page and the list; every other request names
  its project (`?project=<id>`) and is passed on as it is. A request that names
  none goes to the first project that runs, so an old address and a script
  still work.
- **What is general is set once on this computer**: the AI models, the
  language, how many prototypes stay running, updating by itself and where
  the usage log is kept. A project's own choice for one of them is taken over
  once (the first project that comes brings its choices), and never again
  overrides it. Whether the usage log is on stays the team's choice in
  `team.env`, which git shares.
- **The factory a team uses today becomes the first project** when Kobble
  starts: the project the command is started in joins the list. Nothing is done
  by hand, and nothing in the repository changes.
- **The Kobble in use is never the folder a card changes**: Kobble's own
  repository is a project like any other; the Kobble that runs is the
  installed one, and it starts again on a new release when one is ready (a
  project that is the folder the running Kobble runs from is the one case
  that already restarted it, `running-kobble.ts`).
- `--headless` still starts one project alone, on its own address, for an
  app that embeds the factory.

### Consequences

- Good, because switching is instant, nothing is opened by hand, and the
  one Kobble can be updated once for all.
- Good, because a project's records never mix with another's: each factory
  reads and writes only its own folder.
- Bad, because the projects share a process: one that crashes the process
  takes every project's factory with it, and a restart (an update) starts
  all of them again.
- Bad, because a phone that scans a prototype's code reaches the project's
  own port, which only this computer can reach (open).

## More Information

[Projects](../reference/features/projects.md).
