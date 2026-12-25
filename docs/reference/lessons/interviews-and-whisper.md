# Lessons from interviews: Whisper and Sieve's reading

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit turning a long recording into signals, and what do we keep doing because of them?

- **Whisper's default feeds itself its own repeats.** whisper.cpp gives each
  stretch the text before it as a hint, so once it repeats a phrase it keeps
  repeating, and a long recording loses most of its rest (a 47-minute
  walk-through came out as 3,187 words, with about 40 lines of "Yeah. Yeah.";
  without the hint it was 6,749 words in about 4 minutes on an M-series Mac).
  Keep: `transcribe.ts` runs whisper-cli with `-mc 0`, and a unit test checks
  the flag ([run](../../../factory/runs/issue-611-whisper-loops-and-sieve-reading.md)).
- **A transcript is not an interview of one customer.** The old guide assumed
  one customer and an interviewer, and so left out a team walking through its
  own product. Keep: the guide (now `packages/skills/sieve/docs/interviews.md`) expects a raw transcript (no speaker
  names, repeats, misheard names), counts remarks from the team as well, asks
  for the whole text read, and wants each quote copied exactly, never stitched
  from two places. Measured by the planner on one recording: 97 items, 96 of
  97 quotes word-for-word, against 63 items with the old guide; not measured
  again by the build.
- **The real model is never run by the tests.** They stand in for ffmpeg and
  Whisper, so a loop or a stitched quote only shows on a real recording. Check
  a change to either with one long recording by hand.
