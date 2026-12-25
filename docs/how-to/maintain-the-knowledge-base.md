# Maintaining the knowledge base

[Knowledge base](../index.md) · [How-to guides](index.md)

**Type:** How-to · Answers: where does a fact go, and how is a page written?

Kobble's knowledge base has the same shape as every factory's (see
[the knowledge base](../reference/features/knowledge-base.md)). It follows
[Diátaxis](https://diataxis.fr): every page is one of four kinds, and its
folder says which. Decisions are
[MADR](https://adr.github.io/madr/) records. A page says what is true **now**,
one topic per page, each fact in one place; the runs are the diary. Follow
these steps whenever you add or change a page, then run the docs check.

## 1. Choose the kind

Ask what the reader is doing when they open the page:

| The reader wants to…                       | Kind        | Folder         |
| ------------------------------------------ | ----------- | -------------- |
| learn by doing a whole task once           | Tutorial    | `tutorials/`   |
| get one task done, step by step            | How-to      | `how-to/`      |
| look up a fact or a rule                   | Reference   | `reference/`   |
| understand why things are the way they are | Explanation | `explanation/` |

Keep the kinds apart: a reference page does not teach, a how-to does not
explain at length. Link to the other kind instead.

## 2. Find where the fact goes

| The fact is…                                                            | It goes in…                                        |
| ----------------------------------------------------------------------- | -------------------------------------------------- |
| What an area of Kobble does, its rules, where it lives, what is checked | `reference/features/<feature>.md`                  |
| How Kobble is put together: plugs, slots, the extension module, kobolds | `reference/<topic>.md`                             |
| How a part of Kobble is built, beyond its kit's rules                   | `reference/conventions/<part>.md`                  |
| A trap we hit and how to avoid it                                       | `reference/lessons/<topic>.md`                     |
| The steps for a task someone will repeat                                | `how-to/<task>.md`                                 |
| Why Kobble is the way it is, how its parts fit together                 | `explanation/<topic>.md`                           |
| A choice that was accepted, with the options and why                    | `decisions/NNNN-<choice>.md`                       |
| What must stay true in the server or the page (ask before changing it)  | its `BLUEPRINT.md`                                 |
| A rule for everyone working in the repository                           | `AGENTS.md`, and its row in the repository's rules |
| What a company sees first                                               | the `README.md`                                    |
| What happened in a piece of work, and when                              | a run, `runs/issue-N-name.md`                      |

When a fact seems to belong in two places, put it in the more specific page
and link to it from the other.

## 3. Write the page

- **Header:** the title, a line of links back up to the index, and
  `**Type:** <Tutorial | How-to | Reference | Explanation | Index> · Answers: <the question this page answers>`.
  The type must match the folder. Agents use the answers line to decide
  whether to read on.
- **One topic, present tense.** Write what is true now. Never tell a run's
  story in a heading; link the run instead.
- **Short.** About a screen or two. When a page grows past that, split it by
  topic and add the parts to the section's index page.
- **Name the place in the code**: the folder or file, not line numbers.
- **Separate checked from unchecked.** Say what a check or a person verified,
  and list what was not verified.
- **Plain words.** Say what a thing is before naming it.

A decision record has MADR front matter (`status`, `date`,
`decision-makers`) and the sections Context and Problem Statement, Considered
Options, Decision Outcome (with Consequences) and More Information.

A decision takes its card's number: card 962 records `0962-title.md`; a second
one, or one whose number an older decision has, `0962b`, then `0962c`. Without
a card, take the pull request's number, or make a card first. The list in
`decisions/index.md` is written by `npx software-factory check-docs --write`, never
by hand.

## 4. Link it

1. Add a one-line entry to the section's index page (the decisions' list is
   written by the command above). Every page must be linked from somewhere; the
   check reports orphans.
2. Remove or replace any older text that said the same thing, so the fact
   stays in one place.
3. Run the docs check: `npm run check:docs` at the root. It checks the whole
   repository's links and paths, and `docs/` as a knowledge base. In a git
   repository it checks the files git keeps or would keep: what git ignores
   (build output, generated reports) is left out.

A branch that changes code brings these pages in line in the same branch, or
says why none need to change in a commit line `Docs: none, because …`;
`npm run check:docs-follow` fails it otherwise. Write paths from the
repository's root (`packages/server/src/…`), so the check can find them.

## What the check proves, and what it does not

The docs check proves that every local link and `#anchor` points at a file or
heading that exists, that every file or folder path written in backticks
exists (outside history: runs, change logs and sources), that every page sits
in a Diátaxis folder with a matching type line and an `Answers:` question,
that decision records have the MADR name, fields and sections, that no two have
the same number and their list is the one written from them, that every page
is linked, and that pages and blueprints carry no run-diary headings. It
cannot tell whether a statement is still true or said twice: reviewing that is
part of every run.
