---
status: accepted
date: 2026-12-14
decision-makers: the maintainer
---

# One page per stage: Signals collects, Explorations shows open boards, Factory shows Planned

[Knowledge base](../index.md) · [Decisions](index.md)

Refines [0052: Sieve goes through them when asked](0052-sieve-goes-through-them-when-asked.md).

## Context and Problem Statement

The sidebar had a page for each stage, but the stages leaked into each other:
Explorations held a Waiting list and a Later list of ideas nobody was
exploring, Sieve could keep a thing "for later", and feedback from people
(interviews) had no place to come in. Where does each kind of thing live, so
a team looks for it in one place?

## Considered Options

- Keep the pages as they were and add a Sources tab for interviews.
- One page per stage, each owning one kind of thing, with sources brought in
  by one Add popup.

## Decision Outcome

Chosen: the second.

- **Signals collects everything not yet decided**, from every source: the
  live app, tests, the feedback board, the Backlog, retrospectives, notes and
  raw material the team adds, such as interviews. The team adds raw material
  with one Add popup that only throws things in; Sieve reads it and the team
  decides.
- **Sieve has no Later.** A thing is handed off or explored; what is not
  wanted is dismissed. Merge, split and rename are proposals that change
  nothing until the team answers Yes. A dismissed thing heard again comes
  back as a row saying when it was dismissed and how many said it.
- **Explorations shows only open boards.** No Waiting list, no Later. A side
  idea Doodle parks is a signal. A card shows the live picture of its
  prototype when there is one.
- **Factory shows Planned** above To do: agreed big work is a label on a To
  do card, not a column, and the builder skips it until the team presses Let
  in. A hand-off over the team's limit makes a Planned card.
- **Interviews are read locally.** Text and documents are read directly;
  audio and video are written down on the computer with Whisper
  (whisper.cpp, model large-v3-turbo, downloaded once), with ffmpeg pulling
  the sound from video, and never sent to a hosted service. A card made from
  an interview carries Sieve's summary and "from an interview", never the
  person's name or words.

## Consequences

- Explorations left waiting or kept for later by an earlier version move on
  once: waiting ones become signals, later ones Planned cards (the upgrade
  says how many).
- The first recording needs a 1.6 GB download and ffmpeg and whisper-cpp on
  the computer; setup can install them.
- A screenshot as an interview is not supported yet.
