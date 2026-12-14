// An interview: raw material somebody put in Signals to be read, such as
// a recording of a conversation, a video call, a document or pasted text.
// Sieve reads what was said and makes one signal of each thing the person
// asked, wished for or ran into. The interview stays on this computer with
// the signals (signals/interviews/), and so does its file and transcript
// (the file's keeping is in interview-files.ts: this file is read by the
// page too, so it holds no file access).

import { z } from "zod";

import { fileId, text, time } from "./schemas.ts";

// How it came: pasted text, a document (read directly), an audio recording
// or a video call (transcribed here, with Whisper).
export const INTERVIEW_MEDIA = ["text", "document", "audio", "video"] as const;

// Where it is: waiting its turn, being transcribed (audio and video), being
// read by Sieve, read (its signals are made), or failed with a reason.
export const INTERVIEW_STATES = [
  "waiting",
  "transcribing",
  "reading",
  "read",
  "failed",
] as const;

export const interviewSchema = z.strictObject({
  id: fileId.regex(/^I-\d{4,}$/, "an interview's id is I- and four digits"),
  title: text.max(120),
  at: time,
  medium: z.enum(INTERVIEW_MEDIA),
  // The uploaded file's name in the interview's folder; none for pasted text.
  file: z.string().nullable(),
  state: z.enum(INTERVIEW_STATES),
  // What was said, as text, once it is there: the pasted text, a document
  // read, or the transcript.
  text: z.string(),
  // Why it failed, in words, while it is failed.
  problem: z.string().nullable(),
  // The signals Sieve made of it.
  signals: z.array(fileId),
});
export type Interview = z.infer<typeof interviewSchema>;
