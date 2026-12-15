---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# The factory serves the page it started with, and the page waits for the new one

[Knowledge base](../index.md) · [Decisions](index.md)

Refines [0039: An open page follows a factory update](0039-an-open-page-follows-the-update.md).

## Context and Problem Statement

An update replaces the page's files on disk before the factory starts again.
The factory read its page from disk on every request and announced the
build it found there, so the old factory, still running with its old
answers, served and announced the new page. An open page then reloaded onto
code that talked to an older server, and a feature broke until the new
factory was up.

## Considered Options

- The page asks the server for its version and waits, trying again, while
  the server's API is older than the page.
- The factory serves the page it started with, announces that build, and
  tells its pages it is about to start again; a page covers itself until a
  factory that started with the new build answers.

## Decision Outcome

Chosen: the factory serves the page it started with.

- The page's files are read once, when the factory starts (again only while
  there is no `index.html`, a page built after the factory started), and
  kept in memory. The build the stream announces is the page it serves, so
  an old factory announces the old build and a page never reloads onto a
  build whose factory is not there yet.
- Before the factory starts again it sends an `updating` event. An open
  page covers itself ("Updating…", nothing can be clicked) and lifts the
  cover when a factory answers again after its connection dropped, having
  reloaded first when that factory serves another build. The cover never
  gives up: if the new factory never comes up, it stays.
- A factory without a built page says no build when the stream connects (an
  empty `page` event), so a covered page still hears that a factory answers.

### Consequences

- Good, because page and server always change at the same moment, whatever
  an update does to the files in between; no version negotiation in the API.
- Good, because an update installed while kobolds work (the factory waits
  for them) leaves the open pages working on the old build meanwhile.
- Bad, because the factory holds its page in memory (a few megabytes).
- Bad, because a feature broken in the new version itself is not caught.

## More Information

[After an update](../reference/features/after-an-update.md).
