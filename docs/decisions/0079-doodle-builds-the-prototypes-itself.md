---
status: accepted
date: 2026-12-13
decision-makers: the maintainer
---

# Doodle builds the prototypes itself

[Knowledge base](../index.md) · [Decisions](index.md)

> Partly superseded by
> [decision 0080](0080-doodle-builds-the-prototype-itself.md): the chat no
> longer waits while Doodle builds, and a build is no longer a run of its own
> but Doodle's own turn. The one voice and the old stored data still hold.

Completes [0077: Doodle decides the rest, draws in HTML, and has a slim set of tools](0077-doodle-decides-the-rest-and-draws-in-html.md),
whose prototype tools stayed Tinker's: they are Doodle's own now.

## Context and Problem Statement

An exploration's chat had two kobolds in it. Doodle talked the idea through
with the team, and **Tinker**, Doodle's helper, built the prototype
([decision 0005](0005-whiteboard-not-pipeline.md)). Tinker worked in the
background while the team kept talking with Doodle, so the chat moved on
while a prototype was still being made, and the team heard about one
prototype from two voices. Several builds of one exploration could also run
at the same time, each started by a different turn, so it was hard to tell
which change was in which prototype. The owner wants one kobold the team
talks to, and one build at a time.

## Considered Options

- Keep Tinker as Doodle's helper, as it was.
- Keep Tinker, but lock the chat while it builds.
- Let Doodle build the prototypes itself: one voice, the chat waits, one
  build at a time.

## Decision Outcome

Chosen: Doodle builds the prototypes itself.

- **One voice.** Everything Tinker said or showed is now Doodle's, in the
  first person ("I'm building the prototype…", "I made…"), with Doodle's
  face, beret and colour. The team ("Your kobolds") is Sprocket, Doodle,
  Bolt, Mimic and Sieve.
- **The chat waits while Doodle builds.** While a prototype of the
  exploration is being made or changed, or waits its turn, the server
  refuses a new chat message, and the page shows "Doodle is building the
  prototype; you can write again once it is ready." in place of the chat
  box. The Expert, the quick-question taps and the board's actions are not
  locked.
- **One build at a time.** In one exploration, builds run one after another,
  in the order asked; a build asked meanwhile shows as "Waiting for the
  prototype being built" and starts by itself. Explorations do not wait for
  each other.

Under the hood, a build is still a separate Claude Code run in the
prototype's own copy of the code, since it needs write rights there; that run
is told it is Doodle and writes its last words in the first person. Stored
data is unchanged: messages are still kept with `from: "tinker"` (and
`**Tinker:**` in `conversation.md`), and a project start the build worked out
is still marked `"by": "tinker"`, so old conversations keep reading. The page
shows them as Doodle's.

### Consequences

- Good: the team talks with one kobold, which says what it built and what it
  asks next.
- Good: the chat never runs ahead of the prototype, and the order of the
  builds is the order they were asked.
- Bad: the team waits for a build before it can write again; a long build
  holds the chat for its whole time.
- Bad: two builds in one exploration no longer save time by running side by
  side.
- Neutral: the word `tinker` stays in stored data and some file names for
  old conversations; it is never shown.
