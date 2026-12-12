---
status: accepted
date: 2026-12-12
decision-makers: the maintainer
---

# The owner's own assistant presses the page's buttons with an owner token

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The owner often works with an assistant of their own on the same computer
(a Claude Code session outside the factory). They want it to use the
factory for them: start an exploration, talk it through with Doodle, hand
it off, answer the builder, look at the board. The page's buttons answer
only the page, and the app API
([decision 0019](0019-another-program-uses-the-app-token.md)) offers only
cards and signals, so the assistant had to drive a browser or hand the
owner text to paste. How does the owner's assistant use the factory as the
owner does, without opening the buttons to every web page or to every
program that has the app token?

## Considered Options

- Keep it to the browser: the assistant drives the page.
- Grow the app API until it covers what the page does.
- A second token, the owner token, that presses the page's own buttons.

## Decision Outcome

Chosen: the owner token. It is made and kept as the app token is (in
`factory/settings/`, readable by the owner only, printed or replaced with
`software-factory owner-token`), but is a separate secret: an app that has
the app token still gets only the app API. A request from this computer
with `Authorization: Bearer <owner token>` presses any of the page's
buttons, except preparing or sending a release, which goes out to every
factory and stays the owner's own press on the page.

The factory ships the way to use it too: the command `software-factory
kobble …` (explorations started, talked through, handed off; the board
read, the builder answered) and the `kobble` skill, which tells a project's
coding agent to send a change the owner asks for through an exploration
and to pass the decisions back to the owner instead of making them.

### Consequences

- Good, because the assistant goes through the same buttons and the same
  planning as the owner: nothing skips an exploration or a check.
- Good, because another web page still cannot press anything, and an app
  with the app token gets no more than before.
- Bad, because whoever can read the owner's files can now press the
  buttons too. That is already true of the factory's other secrets in
  `settings/`; `--new` shuts the old token out.

## More Information

[The owner token](../reference/owner-token.md).
