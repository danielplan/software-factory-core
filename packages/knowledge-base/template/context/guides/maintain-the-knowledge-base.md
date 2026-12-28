# Maintaining the knowledge base

[Knowledge base](../index.md) · [Guides](index.md)

**Type:** How-to · Answers: where does a fact go, and how is a page written?

Every page sits in the folder of its topic, the same six Kobble's Docs page
shows, and its type line says what kind of page it is. Decisions are
[MADR](https://adr.github.io/madr/) records. A page says what is true **now**,
one topic per page, each fact in one place; the runs are the diary. Follow
these steps whenever you add or change a page, then run the docs check.

## 1. Find where the fact goes

| The fact is…                                                                      | It goes in…                                      | Type                     |
| --------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------ |
| How the product looks and is worded: components, colours, tone                    | `design/<topic>.md`                              | Reference                |
| What a product feature does, its rules, where it lives, what is checked           | `features/<feature>.md`                          | Reference                |
| Product intent: the people who use it, their journeys, how the parts fit together | `built/<topic>.md`                               | Explanation or Reference |
| How this company builds a kind of product, beyond its kit's rules                 | `built/conventions/<kind>.md`                    | Reference                |
| The steps for a task someone will repeat                                          | `guides/<task>.md`                               | How-to                   |
| One whole small thing, done once to learn                                         | `guides/<lesson>.md`                             | Tutorial                 |
| A choice that was accepted, with the options and why                              | `decisions/NNNN-<choice>.md`                     | none: a record           |
| A trap, and how to avoid it                                                       | `lessons/<topic>.md`                             | Reference                |
| Original material as it was given                                                 | `sources/`, never edited; add a newly dated file | none                     |
| What must stay true in one product (ask before changing it)                       | that product's `BLUEPRINT.md`                    |                          |
| Already written in the project's own documentation, outside this folder           | there: link to it, never copy it                 |                          |
| What happened in a piece of work, and when                                        | a run, `runs/issue-N-name.md`                    |                          |

When a fact seems to belong in two places, put it in the more specific page
and link to it from the other.

## 2. Choose the type

The folder says what a page is about; the type says what the reader is doing
([Diátaxis](https://diataxis.fr)):

| The reader wants to…                       | Type        |
| ------------------------------------------ | ----------- |
| learn by doing a whole task once           | Tutorial    |
| get one task done, step by step            | How-to      |
| look up a fact or a rule                   | Reference   |
| understand why things are the way they are | Explanation |

Keep the types apart: a reference page does not teach, a how-to does not
explain at length. Link to the other page instead.

## 3. Write the page

A page answers its question in the first two lines and reads quickly.

### The header

The title, a line of links back up to the index, and
`**Type:** <Tutorial | How-to | Reference | Explanation | Index> · Answers: <the question this page answers>`.
The type is one the folder takes (step 1). Agents use the answers line to decide whether
to read on.

### The order

A reference page about something a product does goes like this. Other pages
take what fits.

1. **The answer first,** in one to three sentences.
2. **A small diagram when there is a flow,** in
   [Mermaid](https://mermaid.js.org), so agents read it as text. At most about
   six boxes.
3. **Short sections** named after what a person does or sees: "When you press
   Merge", "When it stops".
4. **"For agents":** where it is in the code, as a table, and details only
   somebody changing the code needs. What was checked, and what was not, goes
   here.
5. **"Why" last:** links to the decisions.

### The words

- **No paragraph over 70 words.** Lists for conditions, numbered steps for an
  order, tables for "this means that".
- **No file names in sentences above "For agents".** A command or a setting a
  person types is fine.
- **The words the screen uses** for its buttons, columns and states.
- **Name who does it.** An agent goes by its name, not by its job.
- **Plain words.** Say what a thing is before naming it.

### What a page holds

- **One topic, present tense.** Write what is true now. Never tell a run's
  story in a heading; link the run instead.
- **One fact, one page.** Pages that say the same are joined, and the others
  link there.
- **Leave out what the code says better,** such as lists of a component's
  properties, message keys and sizes of things. Leave out when something was
  checked; the runs hold that.
- **Short.** About a screen or two. When a page grows past that, split it by
  topic and add the parts to the section's index page.
- **Name the place in the code** under "For agents": the folder or file, not
  line numbers.

### A decision record

A decision record has MADR front matter (`status`, `date`,
`decision-makers`) and the sections Context and Problem Statement, Considered
Options, Decision Outcome (with Consequences) and More Information.

A decision takes its card's number: card 962 records `0962-title.md`. A second one,
or one whose number an older decision has, is `0962b`, then `0962c`. Without a
card, take the pull request's number, or make a card first. The list in
`decisions/index.md` is written by `npx software-factory check-docs --write`,
never by hand.

## 4. Link it

1. Add a one-line entry to the section's index page (the decisions' list is
   written by the command above). Every page must be linked from somewhere; the
   check reports orphans.
2. Remove or replace any older text that said the same thing, so the fact
   stays in one place.
3. Run the docs check.

## What the check proves, and what it does not

The docs check proves that:

- every local link and `#anchor` points at a file or heading that exists;
- every file or folder path written in backticks exists (outside history:
  runs, change logs and sources);
- every page sits in one of the folders above, with a type line that fits it
  and an `Answers:` question;
- decision records have the MADR name, fields and sections, no two have the
  same number, and their list is the one written from them;
- every page is linked, and pages and blueprints carry no run-diary headings.

It gives a hint, not a failure, for a page over 1,200 words and for a
paragraph over 70 words. It cannot tell whether a statement is still true or
said twice: reviewing that is part of every run.
