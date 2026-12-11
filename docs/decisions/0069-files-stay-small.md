---
status: accepted
date: 2026-12-11
decision-makers: the maintainer
---

# Files stay small

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A factory builds several cards at once, each on its own branch. Their pull
requests kept colliding in merge conflicts, always in the same few files:
a lessons page every card added a lesson to, a translation file per
language every card added words to, a service of thousands of lines, and
an instruction for an AI written as paragraphs of a thousand characters on
one line, where two changes to different sentences touch the same line.
Each conflict costs a merge round and risks losing one side. How do the
files stay in a shape where parallel cards rarely meet?

## Considered Options

- Leave it to the agents' judgement, with a hint in the skills.
- A lint rule per kind of product (max-lines and the like).
- One check for every factory, in the commit hook: limits on lines of
  code, words a page and characters a line, that a file already past them
  may keep but not grow.

## Decision Outcome

Chosen: one check for every factory, `software-factory check-size`, run
on the staged files before each commit.

- Code (and a product's translation files) at most 400 lines a file; a
  page at most 1,200 words (the knowledge base's long-page hint); no line
  over 300 characters, except table rows, one-word lines (a web
  address) and JSON, whose strings can't be broken.
- A file already past a limit is not blocked, but it may not grow: the
  card that would make it bigger moves a part out first. Big files only
  shrink, without a clean-up that stops all work.
  The commit that finishes a merge compares each file with both sides:
  what main brought in was checked on main, so it is not the card's growth.
- What a program writes or history keeps is left alone: generated and
  built files, migrations, `runs/`, `sources/`, data that is not words.
- The skills say how to build to it: split by what each part does, one
  sentence per line in long texts, one file per area for what every card
  adds to (translations, lessons).

### Consequences

- Good: two cards rarely touch the same lines, so fewer conflicts, and
  smaller files are easier to read and change.
- Good: it works the same for every kind of product, without a lint
  setup per kit.
- Bad: a card that touches a big file does some splitting it did not ask
  for.
- Open: the limits are the same for every factory; a team setting for
  them waits until one needs different ones.
