# The factory folder

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: which files does a company's factory keep in its project, and which of them go into git?

```text
acme/                    the project, one repository
├─ AGENTS.md             the project's rules, pointing to factory/AGENTS.md
├─ package.json          the core pinned, the core's scripts, the team's own
├─ lefthook.yml          the git hooks, written by the core
├─ docs/                 the knowledge base, beside the project's own docs
├─ shop/                 a product's code, with product.json and BLUEPRINT.md
└─ factory/              its factory
   ├─ AGENTS.md          the agents' ground rules and workflow
   ├─ hooks.yml          the team's own git hooks, taken in by lefthook.yml
   ├─ factory.json       the company: its kits, extensions and products' folders
   ├─ board.json         the connected board: label, a column per stage
   ├─ setup.json         the setup conversation and its map
   ├─ team.env           the team's settings, in git
   ├─ home.json          how the team arranged Home: order, hidden, half width (when it did)
   ├─ stages.json        the order of stages the team chose (when it did)
   ├─ lines.json         the team's own build lines (when it has some)
   ├─ theme.css          the look of the company's app (when it has one)
   ├─ extensions/        the team's own extensions, one folder each
   ├─ runs/              its history
   ├─ kobble/            explorations, personas, tests, one file each
   ├─ memory/            the shared memory: taste, facts, rules
   └─ settings/          each person's settings and secrets, not in git
```

The made-up company in `examples/acme/` has this shape and is used by the
tests.

## Products

Each product describes itself next to its code: `product.json` (kind, users,
commands (among them `prepare`, run after each sync to make the copy ready:
building a shared package, say), what it needs and, when its kit cannot tell, its type: screen,
backend, data or outside service; and, when its kit's does not fit, the
screen its prototypes are seen on: `phone` or `desktop`) and `BLUEPRINT.md` (its structure, promises
and checks). Its **real environment** is the prototype setup's demo
(`prototype.demo` in `factory.json`; see [the real environment](features/factory/copies/environment.md)):
the product made whole with realistic data, kept working, and the place the
tests that cross parts run. A key the product needs from its owner (a sign-in's keys, a
service's API key) is named under `setup` in `product.json` and kept in the
product's own `.env`, next to its code and ignored by git
([decision 0047](../decisions/0047-the-factory-asks-for-a-products-keys.md)).
What Mimic cannot reach a product can stand in for (`standIns` in
`product.json`, with a made-up login in `standIns.signIn`), or reach for real: `realAi` says its copy has the AI and how to
bring it into a situation
([what the check's copy has](features/factory/checks/feature-check-copy.md)).
`factory.json` lists the products' folders from the project's
root, so the project can move as a whole. The core never names a product; it
reads `productSchema` (`packages/core/src/products/product.ts`) and
`companySchema` (`packages/core/src/company/company.ts`).

## The design pages

`factory.json` names the product's design pages in `design`: paths from the
project's root to the pages of the knowledge base that describe its
components, colours, words and layouts, and to a style file whose CSS
variables (the ones set on `:root`, not those inside a media query) are its
design tokens. Doodle's instructions carry the pages (each with its title)
and the tokens at every turn, and Doodle, building a prototype, is told to read them
before it builds, so drawings and prototypes look like the product without
searching for it. Without `design`, the usual places are looked in:
pages of `docs/` called `design*`, and pages in a `ui/`, `brand/` or
`design/` folder there; an empty list says the product has none. Setup
fills it in from what it finds and, when it finds none, asks the owner once;
the upgrade fills in what it finds for a factory from before, and leaves a
list the team wrote alone (`design-pages.ts` in the core's `setup/`,
`design-words.ts` in the explorations extension). Kobble's own list names its
design system, its design values and `packages/dashboard/src/index.css`.

## Kobble's records

| Records          | Where in `factory/kobble/`                                                                                                     | In git                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| Signals          | `signals/S-0001.json`                                                                                                          | no: they stay on this computer |
| Explorations     | `explorations/X-1/` (`exploration.json`, `board.json`, `conversation.md`, `pictures/`, `handoff.md`)                           | yes                            |
| Personas         | `personas/<id>.json`                                                                                                           | yes                            |
| Tests            | `tests/T-0001.json`                                                                                                            | yes                            |
| The Expert       | `explorations/X-<n>/expert.json` (what it found), `reviewers/house-rules.json`; `decisions.json` and `settings.json` of before | yes                            |
| Test screenshots | `test-shots/T-0001/`                                                                                                           | no: they stay on this computer |

Each record is JSON, checked against its schema
(`packages/core/src/kobble/schemas.ts`, a test's in `persona-tests.ts`)
when it is read and written, and
written whole: to a file beside it, then renamed. `software-factory check`
checks these files and what they name. An exploration keeps its own copy of
the signals it heard, so it reads the same on a teammate's computer.

## Settings

The team's settings (the builder's cards at once, whether the usage log is
kept, whether the team's own extensions load) are in
`factory/team.env`, which git keeps. Each person's own settings with their
secrets are in `factory/settings/`, which git ignores: tokens. What is set
once on this computer for every project (the AI models, the language, where
the usage log is kept, how many prototypes this computer keeps running,
updating by itself) is not in the project at all: it is in Kobble's home
folder (`~/.software-factory/general/`), next to the list of projects
(`projects.json`), the folders of the projects whose factory ran here
(`factories.json`, which the hub reads to tidy their copies) and the
repositories fetched from a link (`projects/`)
([projects](features/everywhere/projects.md)). Jira's API token is kept in `settings/` too; the board
itself is in `board.json`. So is `app-token`, the token another program on
this computer uses for [the app API](app-api.md), and `owner-token`, the
one the owner's own assistant presses the page's buttons with
([the owner token](owner-token.md)).

## Outside the project

The kobolds' working copies sit next to the project, not in it: the
builder's in `<project>-factory-copies/` and the prototypes' in
`<project>-prototypes/`, each with a `<copy>.used` file beside it saying
when it was last used on this computer (which prototypes start again after
a restart). A prototype's copy nobody used for a while (14 days unless set) is
taken away when it has nothing unsaved, and remade from its branch when
it is opened again (`packages/server/src/prototypes/upkeep.ts`). A copy that lost its link to git is moved to
`kept/` beside the copies, never deleted. The usage log, on unless the team
switched it off, is in `<project>-usage/`.

Other copies of the project (worktrees an agent or a person made for a
branch, anywhere) are taken away once they are finished with: while the
builder or the coach is on, the factory sweeps them when it starts, as soon
as it sees a card's pull request merged, and otherwise once an hour
(`packages/server/src/extensions/factory/builder/sweep.ts`). A copy goes only when its branch's
pull request is merged, it has no changes (no new files either; installed
`node_modules` never count) and no program runs in it; the branch stays, here and on origin. A detached or
locked copy, and the builder's and the prototypes' own copies, are never
swept, but a card's prototype (`<project>-prototypes/issue-<n>`), which
goes once its card's pull request is merged. A card's folders go by what the
card is, with everything beside them
([working copies](features/factory/copies/build-copies.md)).
