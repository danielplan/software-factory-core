# The knowledge base

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what shape does every factory's knowledge base have, and how is that shape kept?

## What it does

Every factory keeps what it knows about the company and its products in the
project's `docs/`: one space with the project's own documentation. It has the
same shape everywhere, this one included:

- an index with a reading order;
- `tutorials/`, `how-to/`, `reference/` (with `features/`, `conventions/`,
  `lessons/`) and `explanation/`, after [Diátaxis](https://diataxis.fr);
- `decisions/`, numbered MADR records ([how they are numbered](#decisions));
- `sources/`, original material as it was given, never edited;
- `how-to/maintain-the-knowledge-base.md`, how it is kept.

Every page has a `**Type:** … · Answers: …` line matching its folder, and is
linked from another page. A page says what is true now; the runs say what
happened. The kobolds read it before they work, and the builder brings it in
line with what it built before each pull request.

## How the shape is kept

- **The template** (`packages/knowledge-base/template/context/`) is what a
  new factory starts with.
- **The checks** (`packages/knowledge-base/src/`): links and anchors, paths
  written in backticks, page types, decision records, no orphans, no
  run-diary headings, and the shape itself (`SKELETON` in
  `packages/knowledge-base/src/rules.ts`). A page past 1200 words gets a hint
  to split it.
- **Page size:** a page that grows past 1200 words is refused at the commit
  (`software-factory check-size`). The `record-learnings` skill runs that check
  on its staged pages before it finishes, and puts a lesson whose page is full
  on a new topic page listed in the lessons index.
- **In a company:** `npx software-factory check-docs` runs them on the
  project's `docs/`. The builder runs them before each pull request
  (`knowledgeReport`), so a branch never leaves the knowledge base broken or
  out of shape. The upgrade puts back any page of the shape a project lacks,
  overwriting none (`packages/server/src/upgrade/knowledge-shape.ts`).
- **In this repository:** `npm run check:docs` checks the whole repository's
  links and paths, and `docs/` as a knowledge base (`--knowledge-base docs`).
  `npm run check:docs-follow` fails a branch that changes code and no docs,
  unless a commit says `Docs: none, because …`. Both are in `npm run verify`.

See [decision 0013](../../decisions/0013-knowledge-base-keeps-its-shape.md)
and [maintaining the knowledge base](../../how-to/maintain-the-knowledge-base.md).

## Decisions

A decision takes the number of its card: card 962 records
`0962-title.md`. A card's second decision is `0962b`, then `0962c`; a card
whose number an older decision has starts at `0962b`. Without a card, the
record takes its pull request's number, or a card is made first. Records from
before keep their numbers ([decision
0992](../../decisions/0992-a-decision-takes-its-cards-number.md)).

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
the builder and the feature check work from the same pages.

1. **Doodle** notes a correction that would hold on other screens on the plan,
   as `Correction: …`. A one-off changes that screen only. Nothing is asked
   (`packages/skills/guides/exploration-design-rules.md`).
2. **A clash** with a rule is asked in the chat at once, in the question box:
   keep the rule or replace it, each answer saying what it does, or own words.
3. **The builder** writes the rule at the end of Build, only from the team's
   words and picks, into the product's pages, on the card's branch: the rule
   in one line, a line of context, good beside not with why
   (`packages/skills/skills/record-learnings/design-rules.md`). No hand-off,
   no rule. A rule understood wrong is corrected with a comment on the pull
   request before it is merged.
4. **The Factory card** in Review says `Learned: <rule>`, a line each, and no
   line when there is none. The builder writes that line in the card's run
   file; the factory reads it and keeps it hidden on the review-ready note
   (`packages/server/src/extensions/factory/builder/learned.ts`). A card merged
   by itself goes to Done and does not show it.

## Where it lives

| Part                     | Where                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Template and checks      | `packages/knowledge-base/`                                                                                                     |
| The command              | `packages/server/src/knowledge-check.ts`                                                                                       |
| The builder's round      | `packages/server/src/extensions/factory/builder/knowledge-kept.ts`, `packages/server/src/extensions/factory/builder/checks.ts` |
| The skills that write it | `packages/skills/skills/implement/SKILL.md`, `packages/skills/skills/record-learnings/SKILL.md`                                |
| Docs follow the code     | `scripts/docs-follow.mjs`                                                                                                      |

## Checked and not checked

Checked by tests: every rule above (`packages/knowledge-base/test/check-docs.test.ts`),
the builder's round (`knowledge-kept.test.ts`), the shape put back
(`knowledge-shape.test.ts`); decision numbers and lists
(`decisions.test.ts`, `main-merge.test.ts`,
`upgrade-decision-numbers.test.ts`). The checks cannot tell whether a statement is
still true or said twice: reviewing that is part of every change.

Design rules: checked by tests: the `Learned:` lines read from the run files and carried to
the card (`learned-rules.test.ts`, `proof-hand-over.test.ts`), and what the
guides and skills say (`design-rules-guides.test.ts`). Not checked: how well
Doodle and the builder follow them with a real team.
