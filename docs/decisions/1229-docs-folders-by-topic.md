---
status: accepted
date: 2026-12-28
decision-makers: the maintainer
---

# The docs' folders are the Docs page's parts

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The same files were sorted in two ways. The folders said what kind of page it
is (`tutorials/`, `how-to/`, `reference/`, `explanation/`), the Docs page what
it is about (Design, Features, How it's built, Guides, Decisions, Lessons). A
page seen under Features was in a folder called reference, so a person who
knew one had to learn the other.

## Considered Options

- Keep both.
- Sort the page like the folders.
- Sort the folders like the page, and keep the old folders working for
  projects that have not moved.
- Sort the folders like the page, and move every project.

## Decision Outcome

Chosen: the last. The folders are `design/`, `features/`, `built/`,
`guides/`, `decisions/` and `lessons/`, with `sources/` beside them. People
look for a topic, not for a kind of page. The kind stays on each page's
`**Type:**` line. One layout means that checks, guides and pages name one
place. The upgrade moves a project's docs by itself and sets the links.

### Consequences

- Good: a page's place on the screen is its folder.
- Good: nothing has to know two layouts; only the move knows the old names.
- Bad: a card's branch open during the upgrade may still add a page in an old
  folder. The check fails there and names the page's new place.
- Bad: links from outside the repository to old pages no longer work.
- Bad: the folder alone no longer says how-to or tutorial, explanation or
  reference; the type line does.

## More Information

[The knowledge base](../reference/features/everywhere/knowledge-base.md),
[docs in folders by area](1067-docs-in-folders.md).
