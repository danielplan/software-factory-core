# Interviews

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does an interview put into Signals become signals, and where do its recording and words stay?

## What it does

An interview is raw material: a conversation with a person about the product,
as audio, a video call, a document or pasted text. The team puts it in with
**Add** on the Signals page ([signals](signals.md)); [Sieve](sieve.md) reads
what was said and makes one signal of each separate thing the person asked
for, wished for or ran into, grouped by request with its kind (bug, wish,
feedback) and area ([decision 0086](../../decisions/0086-one-page-per-stage.md)).

- **Text and documents** (`.txt`, `.md`, `.vtt`, `.srt`, `.docx`, `.pdf`) are
  read directly: a Word document's paragraphs, a PDF with `pdftotext`.
- **Audio and video** are written down on this computer with **Whisper**
  (whisper.cpp), never by a hosted service. ffmpeg pulls the sound out of a
  video. The factory installs what is needed (setup can install ffmpeg and
  whisper-cpp) and downloads the model **large-v3-turbo** (about 1.6 GB) once,
  the first time a recording is added, to `~/.software-factory/models`
  (`SOFTWARE_FACTORY_MODELS` changes the place).

Whisper is run with `-mc 0`: it is not given the earlier text as a hint for the
next stretch. By default one repeat ("Yeah. Yeah.") feeds itself and a long
recording loses much of its rest (a 47-minute walk-through came out as 3,187
words; with `-mc 0` it is 6,749, in about 4 minutes on an M-series Mac).

The work runs in the background: a row at the top of the list says "Being
transcribed on this computer…" and then "Sieve is reading it…"; one that
could not be read says why (for example that ffmpeg is not installed). When
Sieve found nothing about the product, the interview says so.

## What Sieve makes of it

Sieve reads the interview alone (guide `packages/skills/guides/read-interview.md`)
and answers each item as a short quote, one line of what was meant, a kind
and an area; only what is about the product the team builds. The guide expects
a raw transcript (no speaker names, repeats, misheard words); counts what a
person sees, does, misses or finds hard, from a customer or from the team
walking through the product, bugs too; asks Sieve to read the whole text, the
second half as much as the first; and wants each quote copied exactly, never
stitched, with the summary saying only what the quote backs. Each item
becomes a signal from the source `interview` that names the interview
(`interview`, `summary`, `area`). The signals are then gone through with the
others, so they show grouped.

A card made from an interview's signals carries Sieve's summary and says it
is from an interview. It never carries the person's name or words, nor the
interview's title (`cardWords` and `cardSource` in `fix-plan.ts`).

## Where it stays

The interview, its file and its transcript are kept on this computer under
`kobble/signals/interviews/`, which the factory's `.gitignore` already names
with the signals. Nothing is sent to a hosted transcription service; Sieve
reads the transcript with the team's own Claude Code like every other kobold.

## Where it lives

`packages/server/src/extensions/signals/`: `interviews.ts` (the work),
`transcribe.ts` (ffmpeg and Whisper), `documents.ts`, `read-interview.ts`;
the record in `packages/core/src/kobble/interview.ts`; the Add popup in
`packages/dashboard/src/extensions/signals/add-interview.tsx`.

## Checked and not checked

Checked by tests: text becoming signals that name the interview, audio
transcribed with a failure said on the interview, Whisper run with stand-in
tools (the model downloaded once, `-mc 0` passed), documents and Sieve's answer
(`interviews.test.ts`), and a card carrying only the summary
(`interview-card.test.ts`). Not checked: a real recording with the real
Whisper model, how well Sieve reads a real interview, and a screenshot as an
interview (not built).
