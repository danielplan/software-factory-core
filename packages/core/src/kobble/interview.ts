// An interview: raw material somebody put in Signals to be read, such as
// a recording of a conversation, a video call, a document or pasted text.
// Sieve reads what was said and makes one signal of each thing the person
// asked, wished for or ran into. The interview stays on this computer with
// the signals (signals/interviews/), and so does its file and transcript.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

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

// Where an interview's uploaded file (a recording, a video, a document) is
// kept on this computer, beside the signals: <kobble folder>/signals/
// interviews/files/<id>/<name>.
const FILE_NAME = /^\w[\w. -]*$/;
const ID = /^I-\d{4,}$/;

function fileOf(root: string, id: string, name: string): string | null {
  if (!ID.test(id) || !FILE_NAME.test(name)) return null;
  return join(root, "signals", "interviews", "files", id, name);
}

// Writes the file and says where; null when the name is not one it keeps.
export function saveInterviewFile(
  root: string,
  id: string,
  name: string,
  bytes: Uint8Array,
): string | null {
  const file = fileOf(root, id, name);
  if (!file) return null;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
  return file;
}

export function interviewFile(
  root: string,
  id: string,
  name: string,
): string | null {
  const file = fileOf(root, id, name);
  return file && existsSync(file) ? file : null;
}
