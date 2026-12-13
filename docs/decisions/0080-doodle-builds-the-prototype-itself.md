---
status: accepted
date: 2026-12-13
decision-makers: the maintainer
---

# Doodle builds the prototype itself, in the same chat

[Knowledge base](../index.md) · [Decisions](index.md)

Supersedes [0079: Doodle builds the prototypes itself](0079-doodle-builds-the-prototypes-itself.md)
where it says the chat waits while Doodle builds and that a build is a run
of its own, and [0053: Doodle follows up once Tinker is done](0053-doodle-follows-up-once-tinker-is-done.md)
and the parts of the decisions that name Tinker, Doodle's former helper
(for example [0025](0025-one-expert-in-the-group-chat.md),
[0030](0030-variants-as-boxes-versions-go-back-on-top.md),
[0065](0065-the-variant-worked-on-is-kept.md)): where they say Tinker, read
Doodle. Refines [0077](0077-doodle-decides-the-rest-and-draws-in-html.md),
whose prototype tools were to be rewritten.

## Context and Problem Statement

A second kobold, Tinker, built the prototypes. Doodle passed it a change and
said "a few minutes"; Tinker posted its own messages in the chat, kept a
queue of changes asked meanwhile, and Doodle followed up once it was done.
The team felt two kobolds, two conversations and a wait where they only
wanted to say "show me" and then "make the button green". How does the
prototype get built in the same chat, steered while it is built?

## Considered Options

- Keep Tinker, and make its queue and messages friendlier.
- Doodle builds in its own turn, in the prototype's copy of the code.

## Decision Outcome

Chosen: the second.

- **One kobold, one chat.** Doodle starts at once when the team wants to try
  the idea, and its steps (files changed, commands run) show open in its own
  message while it builds. Tinker is gone from explorations: its code, its
  prompt after a build and its chat messages are removed.
- **Where it builds.** The `prototype` tool's `start` makes the copy
  (`<project>-prototypes/<exploration>/<key>`, on its branch) and Doodle
  builds there, in its own turn. Its session still starts in the product's
  checkout, so the conversation resumes; Edit and Write may only touch the
  copy (`editFolder`).
- **Rights.** Claude Code cannot limit Bash to a folder. So Bash is refused
  for `.env` files and the product's main checkout, and the guide has Doodle
  run every command from the copy. This is weaker than "Bash there only",
  and said so plainly in the docs.
- **Steering and Stop.** Words sent while Doodle builds reach the running
  turn within seconds, by the existing path (`talk.heard`, `claude.tell`).
  Stop ends the run, and what was made stays.
- **The factory still does its part.** When the turn is over it commits and
  pushes the copy, checks that the prototype starts and its page answers,
  reloads it, and keeps the version in the history. The next turn of Doodle's
  waits for that check. The Expert's moments are seen from Doodle's runs. A
  restart in the middle keeps what was made, finished as a stopped turn is.
- **Tools.** `prototype` (`start`, `variant`, `keep`) replaces
  `make_prototype`, `change_prototype`, `try_prototype`, `dig_deeper` and
  `keep_variant`. The `agree` tool goes: `hand_off` agrees the built
  prototype on the board, and names a variant only when there are several. A
  prototype is never a condition for the hand-off.
- **Hi-fi sketches are the prototype.** Real components, built by Doodle;
  rough ideas stay drawings. Variants only when comparing versions of the
  same thing makes sense; the one picked is the baseline, the others go.
- **Main** is not merged into the branch while Doodle builds, only at the
  next start of the prototype. A persona's test blocks a start, variant or
  keep until it ends; nothing waits in a queue any more.
- **Model.** Doodle builds on the "making prototypes" model and effort
  settings, as Tinker did.
- **Situations.** The prototype's frame on the board has a switch for the
  product's made-up situations (an ordinary day, a first visit, a busy
  week): the exploration page carries `situations`, and
  `POST /api/kobble/explorations/situation` starts the world again from one.
- **Old data stays readable.** Messages with `from: "tinker"` in
  `conversation.md` read as plain words, and a start marked `"by": "tinker"`
  in `factory.json` keeps its meaning (the start was worked out, not written
  by the team).

### Consequences

- Good: the team talks to one kobold, sees it work, and changes the
  prototype while it builds.
- Good: less code: no queue, no held changes, no second conversation.
- Bad: Bash in the copy is not limited by Claude Code itself, only by the
  deny list and the guide.
- Bad: a build is part of Doodle's turn, so a long build keeps the turn
  open; the box stays usable and Stop is always there.
- A company has to do nothing: the guides, tools and page ship together,
  and the upgrade changes no file a company writes.
