# Card #611: Whisper loops lose half a long recording, and Sieve reads it too narrowly

Card: https://github.com/danielplan/software-factory-core/issues/611

## Plan and checks

1. `transcribe.ts`: pass `-mc 0` to whisper-cli. Test: `interviews.test.ts`
   ("Whisper is not fed its earlier text as a hint"); it failed before.
2. `packages/skills/guides/read-interview.md`: replaced with the tested draft
   (the card gave it as bullets; written from them).
3. `docs/reference/features/interviews.md` follows both.

## Reach

- `-mc 0` applies to every recording (audio and video) in every factory.
- The guide is read from the skills package by Sieve's interview reader
  (`read-interview.ts`), so no company file changes: no migration.

## Not checked

A real long recording with the real Whisper model, and how the new guide reads
a real interview. The card's own measurements (6,749 words, no loops, 97
items, 96 of 97 quotes word-for-word) were made by the planner, not here.

## Refactor

Reviewed the diff (`transcribe.ts`, the new test, the guide, `interviews.md`)
against its callers: `whisperTranscriber` is the one place whisper-cli is
called, so `-mc 0` sits where every recording passes; Sieve's reader loads the
guide from the skills package, so nothing else reads it. The new test builds
its own small tools stub rather than sharing the first test's, which is kept
local on purpose (the two test different things). No change worth making.
