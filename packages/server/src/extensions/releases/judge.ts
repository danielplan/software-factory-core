// Parcel's judgement of what was merged: do people have to do something (or
// does something they relied on change or go away)? Yes raises the middle
// number. It answers with the reason in one line, in the team's language,
// and drafts the release's notes in the same answer (notes.ts), keeping to
// what the team asked for in them. Asked when something new was merged
// (pack.ts), never just because the page is read.

import { randomUUID } from "node:crypto";

import {
  type Claude,
  type ReleaseNotes,
  releaseNotesSchema,
} from "@software-factory/core";
import { z } from "zod";

import { inLanguage } from "../../language.ts";
import { type Merged, NOTES_RULE } from "./notes.ts";

// The notes are null when the kobold drafted none.
export type Judgement = {
  act: boolean;
  why: string;
  notes: ReleaseNotes | null;
};

const answerSchema = z.object({
  act: z.boolean(),
  why: z.string().trim().min(1),
  notes: releaseNotesSchema.nullish().catch(null),
});

const TIME_LIMIT_MS = 5 * 60_000;
const LONGEST_BODY = 800;

const RULE = [
  "You decide the number of a product's next release from the pull requests merged since the last one.",
  "Most releases raise only the last number (1.4.2 → 1.4.3), and that includes new things.",
  "The middle number goes up (1.4.3 → 1.5.0) only when people have to do something to take the release, or when something they relied on changes or goes away.",
  "Judge by what each pull request does for the people who use the product, not by how its title starts.",
  'When act is false, why says it is only fixes and improvements (for example "Only fixes and improvements since 1.4.2, nothing to do for anyone").',
  'When act is true, why says what changes for people (for example "Something changes for people: the old export is gone").',
  "why never names the new number nor calls it a patch, minor or major release: the page works the number out and shows it beside your reason.",
  NOTES_RULE,
  "The team may have asked for changes to the notes: keep to every one of them.",
  'Answer with JSON only: {"act": true or false, "why": "one short sentence in plain words", "notes": {"en": [{"kind": "New", "title": "…", "text": "…"}], "it": […], "de": […]}}.',
].join("\n");

// What Parcel is given: the merged work, the version the code says, and
// what the team asked for in the notes, with the notes as they stand.
export type Work = {
  last: string | null;
  merged: Merged[];
  declared: string | null;
  wishes: string[];
  notes: ReleaseNotes | null;
};

export type Judge = (work: Work) => Promise<Judgement | null>;

// Parcel's judgement, or none when it could not give one.
export function judgeWith(claude: Claude, cwd: string): Judge {
  return async (work) => {
    const result = await claude
      .run({
        agent: "releaser",
        cwd,
        prompt: promptOf(work),
        readOnly: true,
        tools: [],
        instructions: inLanguage(RULE),
        session: { id: randomUUID(), resume: false },
        once: true,
        timeLimitMs: TIME_LIMIT_MS,
        onActivity: () => {},
      })
      .catch(() => null);
    return result?.ok ? judgementIn(result.text) : null;
  };
}

function promptOf({ last, merged, declared, wishes, notes }: Work): string {
  const listed = merged.map((one) =>
    [
      `- #${String(one.number)} ${one.title}`,
      one.body.trim().slice(0, LONGEST_BODY),
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return [
    last ? `The last release is ${last}.` : "There is no release yet.",
    declared ? `The code already says the next version is ${declared}.` : "",
    `Merged since:\n${listed.join("\n\n")}`,
    askedFor(wishes),
    wishes.length > 0 && notes
      ? `The notes as they stand:\n${JSON.stringify(notes)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function askedFor(wishes: string[]): string {
  if (wishes.length === 0) return "";
  const lines = wishes.map((wish) => `- ${wish}`).join("\n");
  return `The team asked for these changes to the notes:\n${lines}`;
}

function judgementIn(text: string): Judgement | null {
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    const answer = answerSchema.parse(JSON.parse(text.slice(start, end + 1)));
    const drafted = answer.notes && answer.notes.en.length > 0;
    return { ...answer, notes: drafted ? (answer.notes ?? null) : null };
  } catch {
    return null;
  }
}
