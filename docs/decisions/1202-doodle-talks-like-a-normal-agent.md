---
status: accepted
date: 2026-12-28
decision-makers: the maintainer
---

# Doodle talks like a normal agent

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Somebody asked Doodle a question back. Doodle looked it up, drew the answer
and showed the same question again, saying nothing. Every turn ended with an
order to update the board and the plan and answer in one or two sentences, the
guide sent everything else to the board, and Kobble hid a silent turn by
showing the question as Doodle's words.

## Considered Options

- Make Doodle answer: block a turn without words, or ask for a second answer.
- Take the form away: no order about how to answer, and an open question that
  stays open while the person talks.

## Decision Outcome

Chosen: the second. This replaces the part of
[0098](0098-doodles-question-stands-alone-and-technical-ideas-are-clues.md)
that dropped the words written after a question.

- The guide says to answer what is asked or said first. The turn's prompt says
  nothing about how to answer.
- A question stays open while the person asks or says something else. It folds
  on a tap, when Doodle asks another, or when Doodle says their words answered
  it (`ask`, kind `answered`). What they'll get still folds on their words, so
  an outdated Hand off never stays.
- `ask` no longer tells Doodle to end its answer, and the board and the plan
  may change after it. It still refuses a second question in one answer (one
  question at a time) and does not show an unchanged question twice.
- Nothing is put into a message Doodle wrote no words for: the box stands
  alone.
- The turn's prompt keeps one line a new agent cannot know: keep the plan and
  the board in step, and put answers to pick in `ask`. Without it, Codex
  mostly stopped doing both.

## Consequences

Answers are no longer capped by the prompt, so they can run longer than
before, mostly where Doodle reports on what it built.
