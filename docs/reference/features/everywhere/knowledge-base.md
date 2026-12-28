# The knowledge base

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: what shape does every factory's knowledge base have, and how is that shape kept?

## What it does

Every factory keeps what it knows about the company and its products in the
project's `docs/`: one space with the project's own documentation. It has the
same shape everywhere, this one included:

- an index with a reading order;
- one folder per part of [the Docs page](docs.md): `design/` (once there is a
  design page), `features/`, `built/` (with `conventions/`), `guides/`,
  `decisions/` and `lessons/`;
- decisions as numbered MADR records ([how they are numbered](#decisions));
- `sources/`, original material as it was given, never edited;
- a guide, `maintain-the-knowledge-base.md`, that says how it is kept.

Every page has a `**Type:** … · Answers: …` line and is linked from another
page. The folder says what a page is about, the type what kind of page it is:
a guide is a How-to or a Tutorial, a page in `built/` an Explanation or a
Reference, the others a Reference. A page says what is true now; the runs say
what happened. The kobolds read it before they work, and the builder brings it
in line with what it built before each pull request.

## How the shape is kept

- **The old folders** (`tutorials/`, `how-to/`, `reference/`, `explanation/`)
  are not kept: the upgrade moves a project's pages and sets every link
  ([how, and by hand](../../../how-to/move-the-docs-by-topic.md)). The check names the new
  place of a page that still turns up in one, as from a card's branch opened
  before the upgrade
  ([decision 1229](../../../decisions/1229-docs-folders-by-topic.md)).
- **The template** (`packages/knowledge-base/template/context/`) is what a
  new factory starts with.
- **The checks** (`packages/knowledge-base/src/`): links and anchors, paths
  written in backticks, page types, decision records, no orphans, no
  run-diary headings, and the shape itself (`SHAPE` in
  `packages/knowledge-base/src/layout.ts`). A page past 1200 words gets a hint
  to split it, and a page with a paragraph over 70 words gets one to say it
  shorter. A hint fails nothing.
- **Page size:** a page that grows past 1200 words is refused at the commit
  (`software-factory check-size`). A longer page
  may stay, or move to another folder, as long as it doesn't grow (the trail
  of links at its top doesn't count then). The builder runs that check
  on what it commits, and puts a lesson whose page is full
  on a new topic page listed in the lessons index.
- **Folders and overviews:** pages may sit in folders. An `index.md` with the
  mark `<!-- Written from the pages … -->` is an overview: its list is written
  from the folder by `check-docs --write` (the folders in it, then its pages,
  each with its heading and `Answers:` line). The order in the list is kept,
  a new page goes last, a removed one leaves. The check refuses an overview
  that is not up to date, and bringing main into a card's branch writes it
  again, so two cards that add a page never clash. An index without the mark
  is left as it is, so a project with flat docs is unchanged
  (`packages/knowledge-base/src/overviews.ts`,
  [decision 1067](../../../decisions/1067-docs-in-folders.md)).
- **In a company:** `npx software-factory check-docs` runs them on the
  project's `docs/`. The builder runs them before each pull request
  (`knowledgeReport`), so a branch never leaves the knowledge base broken or
  out of shape. The upgrade puts back any page of the shape a project lacks,
  overwriting none (`packages/server/src/upgrade/knowledge-shape.ts`).
- **In this repository:** `npm run check:docs` checks the whole repository's
  links and paths, and `docs/` as a knowledge base (`--knowledge-base docs`).
  `npm run check:docs-follow` fails a branch that changes code and no docs,
  unless a commit says `Docs: none, because …`. Both are in `npm run verify`.

See [decision 0013](../../../decisions/0013-knowledge-base-keeps-its-shape.md)
and [maintaining the knowledge base](../../../how-to/maintain-the-knowledge-base.md).

## Decisions

A decision takes the number of its card: card 962 records
`0962-title.md`. A card's second decision is `0962b`, then `0962c`; a card
whose number an older decision has starts at `0962b`. Without a card, the
record takes its pull request's number, or a card is made first. Records from
before keep their numbers ([decision
0992](../../../decisions/0992-a-decision-takes-its-cards-number.md)).

The list in `decisions/index.md` is written from the records, in the order of
their numbers, with what supersedes a record taken from its `status`.
`npx software-factory check-docs --write` writes it; the check refuses a list
that is not up to date and the same number twice, naming the name to use. A
long list may be split: an index in a folder below (`first-fifty/` here) keeps
the records it names. The line above the main list names the day numbering by
card began; records up to that day stand first, so a young project's new low
numbers still follow its old ones. When main is brought into a card's branch
and only a list clashes, it is written again, without an agent. The upgrade
(0.16.7) adds the rule to the project's page on keeping the knowledge base,
moves what its list said after a record into the record's `status`, writes the
list and renames nothing
(`packages/knowledge-base/src/decisions.ts`,
`packages/server/src/upgrade/decision-numbers.ts`).

## Design rules that learn from the team

A product's UI docs are its design pages (`design` in `factory.json`). Doodle,
the builder and Mimic work from the same pages.

1. **Doodle** writes a correction that would hold on other screens into the
   page that covers it, while you talk (its edits there go out with
   [the shared memory](shared-memory.md)). A one-off changes that screen only.
2. **A clash** with a rule is asked in the chat at once, in the question box:
   keep the rule or replace it, each answer saying what it does, or own words.
3. **The builder** writes a correction from a review, on the card's branch:
   the rule in one line, a line of context, good beside not with why
   (`packages/skills/skills/build/docs/screens.md`).
4. It writes `Learned: <rule>` on the card's page, a line each.

## Where it lives

| Part                    | Where                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------- |
| Template and checks     | `packages/knowledge-base/`                                                         |
| The command             | `packages/server/src/knowledge-check.ts`                                           |
| The check in All tests  | `packages/server/src/extensions/factory/builder/check-reports.ts`, `checks.ts`     |
| The pages that write it | `packages/skills/skills/build/SKILL.md`, `packages/skills/skills/factory/SKILL.md` |
| Docs follow the code    | `scripts/docs-follow.mjs`                                                          |

## Checked and not checked

Checked by tests: every rule above (`packages/knowledge-base/test/check-docs.test.ts`),
the shape put back
(`knowledge-shape.test.ts`); decision numbers and lists
(`decisions.test.ts`, `main-merge.test.ts`,
`overviews.test.ts`,
`upgrade-decision-numbers.test.ts`). The checks cannot tell whether a statement is
still true or said twice: reviewing that is part of every change.

Design rules: checked by tests: what the pages and guides say
(`design-rules-guides.test.ts`). Not checked: how well Doodle and the builder
follow them with a real team.
